import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-utils";

export async function GET(req: NextRequest) {
  try {
    const db = await getDb();
    const q = (req.nextUrl.searchParams.get("q") || "").trim();
    const category = req.nextUrl.searchParams.get("category");

    let sql = "SELECT * FROM inventory_items WHERE 1=1";
    const params: unknown[] = [];
    if (category && category !== "Todas") {
      sql += " AND category = ?";
      params.push(category);
    }
    if (q) {
      sql += " AND (name ILIKE ? OR sku ILIKE ? OR supplier ILIKE ? OR batch ILIKE ?)";
      params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
    }
    sql += " ORDER BY name ASC";

    const items = await db.prepare(sql).all(...params);
    const movements = await db
      .prepare(`
        SELECT m.*, i.name AS item_name
        FROM inventory_movements m
        JOIN inventory_items i ON i.id = m.item_id
        ORDER BY m.id DESC
        LIMIT 30
      `)
      .all();

    return jsonOk({ items, movements });
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao listar estoque", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) return jsonError("Nome do item é obrigatório");

    const qty = Number(body.quantity ?? 0);
    const db = await getDb();

    const createdId = await db.transaction(async (tx) => {
      const res = await tx
        .prepare(`
          INSERT INTO inventory_items (name, sku, category, unit, quantity, min_quantity, cost_price, sale_price, batch, expiry_date, supplier, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          name,
          String(body.sku || "").trim(),
          String(body.category || "Medicamento").trim(),
          String(body.unit || "un").trim(),
          qty,
          Number(body.min_quantity ?? 5),
          Number(body.cost_price ?? 0),
          Number(body.sale_price ?? 0),
          String(body.batch || "").trim(),
          String(body.expiry_date || "").trim(),
          String(body.supplier || "").trim(),
          String(body.notes || "").trim()
        );

      const newId = Number(res.lastInsertRowid);
      if (qty > 0) {
        await tx.prepare(`
          INSERT INTO inventory_movements (item_id, type, quantity, reason)
          VALUES (?, 'Entrada', ?, 'Cadastro inicial em estoque')
        `).run(newId, qty);
      }
      return newId;
    });

    const created = await db.prepare("SELECT * FROM inventory_items WHERE id = ?").get(createdId);
    return jsonOk(created, 201);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao cadastrar item de estoque", 500);
  }
}
