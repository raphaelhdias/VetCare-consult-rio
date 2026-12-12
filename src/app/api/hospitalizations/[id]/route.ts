import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk, nowLocalDateTime, parseId } from "@/lib/api-utils";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return jsonError("ID inválido");
    const body = await req.json();
    const db = await getDb();

    const dischargedAt =
      body.status === "Alta" || body.status === "Óbito" ? body.discharged_at || nowLocalDateTime() : body.discharged_at ?? null;

    await db.prepare(`
      UPDATE hospitalizations
      SET status = COALESCE(?, status),
          bed_name = COALESCE(?, bed_name),
          protocol = COALESCE(?, protocol),
          feeding_notes = COALESCE(?, feeding_notes),
          expected_discharge_at = COALESCE(?, expected_discharge_at),
          discharged_at = COALESCE(?, discharged_at)
      WHERE id = ?
    `).run(
      body.status ?? null,
      body.bed_name ?? null,
      body.protocol ?? null,
      body.feeding_notes ?? null,
      body.expected_discharge_at ?? null,
      dischargedAt,
      id
    );

    const updated = await db
      .prepare(`
        SELECT h.*, p.name AS pet_name, p.species AS pet_species, p.weight_kg AS pet_weight,
               t.name AS tutor_name, t.phone AS tutor_phone
        FROM hospitalizations h
        JOIN pets p ON p.id = h.pet_id
        JOIN tutors t ON t.id = p.tutor_id
        WHERE h.id = ?
      `)
      .get(id);
    return jsonOk(updated);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao atualizar internação", 500);
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await params;
    const id = parseId(rawId);
    if (!id) return jsonError("ID inválido");
    const body = await req.json();
    const db = await getDb();

    const res = await db
      .prepare(`
        INSERT INTO hospitalization_logs (hospitalization_id, logged_at, temperature_c, notes, medication_given, author)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(
        id,
        String(body.logged_at || nowLocalDateTime()),
        body.temperature_c !== "" && body.temperature_c !== null && body.temperature_c !== undefined
          ? Number(body.temperature_c)
          : null,
        String(body.notes || "").trim(),
        String(body.medication_given || "").trim(),
        String(body.author || "Dra. Mariana Costa").trim()
      );

    const created = await db
      .prepare("SELECT * FROM hospitalization_logs WHERE id = ?")
      .get(Number(res.lastInsertRowid));
    return jsonOk(created, 201);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao registrar evolução", 500);
  }
}
