import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk, parseId } from "@/lib/api-utils";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return jsonError("ID inválido");
    const body = await req.json();
    const db = await getDb();

    const item = await db.prepare("SELECT * FROM inventory_items WHERE id = ?").get(id) as
      | { id: number; quantity: number }
      | undefined;
    if (!item) return jsonError("Item não encontrado", 404);

    if (body.movement_type && body.movement_qty !== undefined) {
      const qty = Number(body.movement_qty);
      if (Number.isNaN(qty) || qty < 0) return jsonError("Quantidade inválida");

      let newQty = Number(item.quantity);
      if (body.movement_type === "Entrada") newQty += qty;
      else if (body.movement_type === "Saída") newQty = Math.max(0, newQty - qty);
      else if (body.movement_type === "Ajuste") newQty = qty;

      await db.transaction(async (tx) => {
        await tx.prepare("UPDATE inventory_items SET quantity = ?, updated_at = vet_now() WHERE id = ?").run(
          newQty,
          id
        );
        await tx.prepare(`
          INSERT INTO inventory_movements (item_id, type, quantity, reason)
          VALUES (?, ?, ?, ?)
        `).run(id, String(body.movement_type), qty, String(body.reason || "Movimentação manual").trim());
      });
      return jsonOk(await db.prepare("SELECT * FROM inventory_items WHERE id = ?").get(id));
    }

    await db.prepare(`
      UPDATE inventory_items
      SET name = ?, sku = ?, category = ?, unit = ?, min_quantity = ?, cost_price = ?, sale_price = ?,
          batch = ?, expiry_date = ?, supplier = ?, notes = ?, updated_at = vet_now()
      WHERE id = ?
    `).run(
      String(body.name || "").trim(),
      String(body.sku || "").trim(),
      String(body.category || "Medicamento").trim(),
      String(body.unit || "un").trim(),
      Number(body.min_quantity ?? 5),
      Number(body.cost_price ?? 0),
      Number(body.sale_price ?? 0),
      String(body.batch || "").trim(),
      String(body.expiry_date || "").trim(),
      String(body.supplier || "").trim(),
      String(body.notes || "").trim(),
      id
    );
    return jsonOk(await db.prepare("SELECT * FROM inventory_items WHERE id = ?").get(id));
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao atualizar estoque", 500);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return jsonError("ID inválido");
    const db = await getDb();
    await db.prepare("DELETE FROM inventory_items WHERE id = ?").run(id);
    return jsonOk({ deleted: true });
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao excluir item", 500);
  }
}
