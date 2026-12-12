import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk, parseId } from "@/lib/api-utils";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return jsonError("ID inválido");
    const db = await getDb();
    await db.prepare("DELETE FROM vaccinations WHERE id = ?").run(id);
    return jsonOk({ deleted: true });
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao remover registro vacinal", 500);
  }
}
