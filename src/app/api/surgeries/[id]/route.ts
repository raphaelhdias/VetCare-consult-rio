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

    await db.prepare(`
      UPDATE surgeries
      SET status = COALESCE(?, status),
          pre_op_fasting_ok = COALESCE(?, pre_op_fasting_ok),
          consent_signed = COALESCE(?, consent_signed),
          post_op_notes = COALESCE(?, post_op_notes)
      WHERE id = ?
    `).run(
      body.status ?? null,
      body.pre_op_fasting_ok !== undefined ? (body.pre_op_fasting_ok ? 1 : 0) : null,
      body.consent_signed !== undefined ? (body.consent_signed ? 1 : 0) : null,
      body.post_op_notes ?? null,
      id
    );

    const updated = await db
      .prepare(`
        SELECT s.*, p.name AS pet_name, p.species AS pet_species, t.name AS tutor_name, t.phone AS tutor_phone
        FROM surgeries s
        JOIN pets p ON p.id = s.pet_id
        JOIN tutors t ON t.id = p.tutor_id
        WHERE s.id = ?
      `)
      .get(id);
    return jsonOk(updated);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao atualizar cirurgia", 500);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return jsonError("ID inválido");
    const db = await getDb();
    await db.prepare("DELETE FROM surgeries WHERE id = ?").run(id);
    return jsonOk({ deleted: true });
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao remover cirurgia", 500);
  }
}
