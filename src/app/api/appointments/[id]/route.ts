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

    const existing = await db.prepare("SELECT * FROM appointments WHERE id = ?").get(id);
    if (!existing) return jsonError("Agendamento não encontrado", 404);

    await db.prepare(`
      UPDATE appointments
      SET status = COALESCE(?, status),
          scheduled_at = COALESCE(?, scheduled_at),
          service_type = COALESCE(?, service_type),
          modality = COALESCE(?, modality),
          home_address = COALESCE(?, home_address),
          travel_fee = COALESCE(?, travel_fee),
          price = COALESCE(?, price),
          reason = COALESCE(?, reason)
      WHERE id = ?
    `).run(
      body.status ?? null,
      body.scheduled_at ?? null,
      body.service_type ?? null,
      body.modality ?? null,
      body.home_address ?? null,
      body.travel_fee !== undefined ? Number(body.travel_fee) : null,
      body.price !== undefined ? Number(body.price) : null,
      body.reason ?? null,
      id
    );

    const updated = await db
      .prepare(`
        SELECT a.*, p.name AS pet_name, p.species AS pet_species, t.name AS tutor_name, t.phone AS tutor_phone
        FROM appointments a
        JOIN pets p ON p.id = a.pet_id
        JOIN tutors t ON t.id = a.tutor_id
        WHERE a.id = ?
      `)
      .get(id);
    return jsonOk(updated);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao atualizar agendamento", 500);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return jsonError("ID inválido");
    const db = await getDb();
    await db.prepare("DELETE FROM appointments WHERE id = ?").run(id);
    return jsonOk({ deleted: true });
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao excluir agendamento", 500);
  }
}
