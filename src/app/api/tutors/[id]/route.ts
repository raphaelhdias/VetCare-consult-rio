import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk, parseId } from "@/lib/api-utils";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return jsonError("ID inválido");
    const db = await getDb();
    const tutor = await db.prepare("SELECT * FROM tutors WHERE id = ?").get(id);
    if (!tutor) return jsonError("Tutor não encontrado", 404);
    const pets = await db.prepare("SELECT * FROM pets WHERE tutor_id = ? ORDER BY name ASC").all(id);
    return jsonOk({ ...tutor, pets });
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao buscar tutor", 500);
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return jsonError("ID inválido");
    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) return jsonError("Nome do tutor é obrigatório");

    const db = await getDb();
    await db.prepare(`
      UPDATE tutors
      SET name = ?, cpf = ?, phone = ?, email = ?, cep = ?, address = ?, neighborhood = ?, city = ?, reference_point = ?, notes = ?
      WHERE id = ?
    `).run(
      name,
      String(body.cpf || "").trim(),
      String(body.phone || "").trim(),
      String(body.email || "").trim(),
      String(body.cep || "").trim(),
      String(body.address || "").trim(),
      String(body.neighborhood || "").trim(),
      String(body.city || "").trim(),
      String(body.reference_point || "").trim(),
      String(body.notes || "").trim(),
      id
    );
    const updated = await db.prepare("SELECT * FROM tutors WHERE id = ?").get(id);
    return jsonOk(updated);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao atualizar tutor", 500);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return jsonError("ID inválido");
    const db = await getDb();
    await db.prepare("DELETE FROM tutors WHERE id = ?").run(id);
    return jsonOk({ deleted: true });
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao excluir tutor", 500);
  }
}
