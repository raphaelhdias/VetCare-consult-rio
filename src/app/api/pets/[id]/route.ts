import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk, parseId } from "@/lib/api-utils";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return jsonError("ID inválido");
    const db = await getDb();
    const pet = await db
      .prepare(`
        SELECT p.*, t.name AS tutor_name, t.phone AS tutor_phone, t.cpf AS tutor_cpf,
               t.address AS tutor_address, t.neighborhood AS tutor_neighborhood, t.reference_point AS tutor_reference
        FROM pets p
        JOIN tutors t ON t.id = p.tutor_id
        WHERE p.id = ?
      `)
      .get(id);
    if (!pet) return jsonError("Paciente não encontrado", 404);

    const records = await db.prepare("SELECT * FROM medical_records WHERE pet_id = ? ORDER BY attended_at DESC").all(id);
    const vaccinations = await db.prepare("SELECT * FROM vaccinations WHERE pet_id = ? ORDER BY applied_at DESC").all(id);
    const prescriptions = await db.prepare("SELECT * FROM prescriptions WHERE pet_id = ? ORDER BY issued_at DESC, id DESC").all(id);
    const appointments = await db.prepare("SELECT * FROM appointments WHERE pet_id = ? ORDER BY scheduled_at DESC").all(id);
    const hospitalizations = await db.prepare("SELECT * FROM hospitalizations WHERE pet_id = ? ORDER BY admission_at DESC").all(id);
    const surgeries = await db.prepare("SELECT * FROM surgeries WHERE pet_id = ? ORDER BY scheduled_at DESC").all(id);

    return jsonOk({
      pet,
      records,
      vaccinations,
      prescriptions,
      appointments,
      hospitalizations,
      surgeries,
    });
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao carregar ficha do paciente", 500);
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return jsonError("ID inválido");
    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) return jsonError("Nome do pet é obrigatório");

    const db = await getDb();
    await db.prepare(`
      UPDATE pets
      SET tutor_id = ?, name = ?, species = ?, breed = ?, sex = ?, birth_date = ?, weight_kg = ?,
          coat_color = ?, neutered = ?, microchip = ?, allergies = ?, notes = ?
      WHERE id = ?
    `).run(
      Number(body.tutor_id),
      name,
      String(body.species || "Cão").trim(),
      String(body.breed || "SRD").trim(),
      String(body.sex || "Macho").trim(),
      String(body.birth_date || "").trim(),
      body.weight_kg !== "" && body.weight_kg !== null && body.weight_kg !== undefined ? Number(body.weight_kg) : null,
      String(body.coat_color || "").trim(),
      body.neutered ? 1 : 0,
      String(body.microchip || "").trim(),
      String(body.allergies || "").trim(),
      String(body.notes || "").trim(),
      id
    );
    const updated = await db.prepare("SELECT * FROM pets WHERE id = ?").get(id);
    return jsonOk(updated);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao atualizar paciente", 500);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return jsonError("ID inválido");
    const db = await getDb();
    await db.prepare("DELETE FROM pets WHERE id = ?").run(id);
    return jsonOk({ deleted: true });
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao excluir paciente", 500);
  }
}
