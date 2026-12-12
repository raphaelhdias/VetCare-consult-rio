import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk, nowLocalDateTime, todayLocalISO } from "@/lib/api-utils";
import type { FinancialItem } from "@/lib/types";

export async function GET() {
  try {
    const db = await getDb();
    const today = todayLocalISO();
    const monthPrefix = today.slice(0, 7);

    const transactionRows = await db
      .prepare(`
        SELECT f.*, t.name AS tutor_name, p.name AS pet_name
        FROM financial_transactions f
        LEFT JOIN tutors t ON t.id = f.tutor_id
        LEFT JOIN pets p ON p.id = f.pet_id
        ORDER BY f.occurred_at DESC, f.id DESC
      `)
      .all();
    const transactions = transactionRows.map((r) => ({
      ...r,
      items: JSON.parse(String(r.items_json || "[]")),
    }));

    const todaySum = await db
      .prepare(`
        SELECT
          COALESCE(SUM(CASE WHEN type = 'Entrada' AND status = 'Pago' THEN amount ELSE 0 END), 0) AS income,
          COALESCE(SUM(CASE WHEN type = 'Saída' AND status = 'Pago' THEN amount ELSE 0 END), 0) AS expense
        FROM financial_transactions
        WHERE substr(occurred_at, 1, 10) = ?
      `)
      .get(today) as { income: number; expense: number };

    const monthSum = await db
      .prepare(`
        SELECT
          COALESCE(SUM(CASE WHEN type = 'Entrada' AND status = 'Pago' THEN amount ELSE 0 END), 0) AS income,
          COALESCE(SUM(CASE WHEN type = 'Saída' AND status = 'Pago' THEN amount ELSE 0 END), 0) AS expense,
          COALESCE(SUM(CASE WHEN type = 'Entrada' AND status = 'Pendente' THEN amount ELSE 0 END), 0) AS pending
        FROM financial_transactions
        WHERE substr(occurred_at, 1, 7) = ?
      `)
      .get(monthPrefix) as { income: number; expense: number; pending: number };

    return jsonOk({
      transactions,
      summary: {
        todayIncome: Number(todaySum?.income ?? 0),
        todayExpense: Number(todaySum?.expense ?? 0),
        monthIncome: Number(monthSum?.income ?? 0),
        monthExpense: Number(monthSum?.expense ?? 0),
        pendingReceivables: Number(monthSum?.pending ?? 0),
      },
    });
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao carregar financeiro", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const type = body.type === "Saída" ? "Saída" : "Entrada";
    const items: FinancialItem[] = Array.isArray(body.items) ? body.items : [];
    const computedAmount =
      items.length > 0
        ? items.reduce((acc, it) => acc + Number(it.qty || 0) * Number(it.unit_price || 0), 0)
        : Number(body.amount ?? 0);

    if (computedAmount <= 0) return jsonError("Informe um valor maior que zero");

    const description =
      String(body.description || "").trim() ||
      (items.length > 0 ? items.map((i) => `${i.qty}x ${i.name}`).join(", ") : "Lançamento");

    const db = await getDb();
    const txId = await db.transaction(async (tx) => {
      const res = await tx
        .prepare(`
          INSERT INTO financial_transactions (type, category, description, amount, payment_method, tutor_id, pet_id, items_json, occurred_at, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          type,
          String(body.category || (type === "Entrada" ? "Venda PDV" : "Despesa Fixa")),
          description,
          computedAmount,
          String(body.payment_method || "PIX"),
          body.tutor_id ? Number(body.tutor_id) : null,
          body.pet_id ? Number(body.pet_id) : null,
          JSON.stringify(items),
          String(body.occurred_at || nowLocalDateTime()),
          String(body.status || "Pago")
        );

      const newId = Number(res.lastInsertRowid);

      // Deduct sold inventory items atomically
      if (type === "Entrada" && items.length > 0) {
        const updateStock = tx.prepare(
          "UPDATE inventory_items SET quantity = GREATEST(0, quantity - ?), updated_at = vet_now() WHERE id = ?"
        );
        const insertMove = tx.prepare(`
          INSERT INTO inventory_movements (item_id, type, quantity, reason, reference_id)
          VALUES (?, 'Saída', ?, ?, ?)
        `);

        for (const item of items) {
          if (item.inventory_item_id && Number(item.qty) > 0) {
            await updateStock.run(Number(item.qty), Number(item.inventory_item_id));
            await insertMove.run(Number(item.inventory_item_id), Number(item.qty), `Venda PDV #${newId}`, newId);
          }
        }
      }

      return newId;
    });

    const created = await db
      .prepare(`
        SELECT f.*, t.name AS tutor_name, p.name AS pet_name
        FROM financial_transactions f
        LEFT JOIN tutors t ON t.id = f.tutor_id
        LEFT JOIN pets p ON p.id = f.pet_id
        WHERE f.id = ?
      `)
      .get(txId);

    return jsonOk(
      {
        ...created,
        items: JSON.parse(String(created?.items_json || "[]")),
      },
      201
    );
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao registrar movimentação financeira", 500);
  }
}
