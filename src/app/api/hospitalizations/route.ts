import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk, nowLocalDateTime } from "@/lib/api-utils";

export async function GET() {
  try {
    const db = await getDb();
    const hospitalizations = await db
      .prepare(`
        SELECT h.*, p.name AS pet_name, p.species AS pet_species, p.weight_kg AS pet_weight,
               t.name AS tutor_name, t.phone AS tutor_phone
        FROM hospitalizations h
        JOIN pets p ON p.id = h.pet_id
        JOIN tutors t ON t.id = p.tutor_id
        ORDER BY CASE WHEN h.status IN ('Internado', 'Em Observação') THEN 0 ELSE 1 END, h.admission_at DESC
      `)
      .all();

    const logs = await db
      .prepare("SELECT * FROM hospitalization_logs ORDER BY logged_at DESC, id DESC")
      .all();

    return jsonOk({ hospitalizations, logs });
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao listar internações", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const petId = Number(body.pet_id);
    if (!petId) return jsonError("Paciente é obrigatório");

    const db = await getDb();
    const res = await db
      .prepare(`
        INSERT INTO hospitalizations (pet_id, bed_name, admission_at, expected_discharge_at, status, reason, protocol, feeding_notes, daily_rate)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        petId,
        String(body.bed_name || "Baia 01").trim(),
        String(body.admission_at || nowLocalDateTime()),
        String(body.expected_discharge_at || "").trim(),
        String(body.status || "Internado"),
        String(body.reason || "").trim(),
        String(body.protocol || "").trim(),
        String(body.feeding_notes || "").trim(),
        Number(body.daily_rate ?? 180)
      );

    const created = await db
      .prepare(`
        SELECT h.*, p.name AS pet_name, p.species AS pet_species, p.weight_kg AS pet_weight,
               t.name AS tutor_name, t.phone AS tutor_phone
        FROM hospitalizations h
        JOIN pets p ON p.id = h.pet_id
        JOIN tutors t ON t.id = p.tutor_id
        WHERE h.id = ?
      `)
      .get(Number(res.lastInsertRowid));
    return jsonOk(created, 201);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao registrar internação", 500);
  }
}
