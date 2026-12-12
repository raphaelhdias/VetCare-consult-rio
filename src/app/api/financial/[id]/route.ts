import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk, parseId } from "@/lib/api-utils";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return jsonError("ID inválido");
    const body = await req.json();
    const db = await getDb();
    await db.prepare("UPDATE financial_transactions SET status = ? WHERE id = ?").run(
      body.status === "Pendente" ? "Pendente" : "Pago",
      id
    );
    return jsonOk(await db.prepare("SELECT * FROM financial_transactions WHERE id = ?").get(id));
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao atualizar lançamento", 500);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return jsonError("ID inválido");
    const db = await getDb();
    await db.prepare("DELETE FROM financial_transactions WHERE id = ?").run(id);
    return jsonOk({ deleted: true });
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao excluir lançamento", 500);
  }
}
