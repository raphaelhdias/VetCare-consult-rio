import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-utils";

export async function GET() {
  try {
    const db = await getDb();
    const rows = await db
      .prepare(`
        SELECT s.*, p.name AS pet_name, p.species AS pet_species, t.name AS tutor_name, t.phone AS tutor_phone
        FROM surgeries s
        JOIN pets p ON p.id = s.pet_id
        JOIN tutors t ON t.id = p.tutor_id
        ORDER BY s.scheduled_at DESC
      `)
      .all();
    return jsonOk(rows);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao listar cirurgias", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const petId = Number(body.pet_id);
    const proc = String(body.procedure_name || "").trim();
    const scheduledAt = String(body.scheduled_at || "").trim();
    if (!petId || !proc || !scheduledAt) return jsonError("Paciente, procedimento e data/hora são obrigatórios");

    const db = await getDb();
    const res = await db
      .prepare(`
        INSERT INTO surgeries (pet_id, procedure_name, scheduled_at, status, surgeon_name, anesthesia_type, pre_op_fasting_ok, consent_signed, risk_level, estimated_price, post_op_notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        petId,
        proc,
        scheduledAt,
        String(body.status || "Agendada"),
        String(body.surgeon_name || "Dra. Mariana Costa").trim(),
        String(body.anesthesia_type || "Inalatória").trim(),
        body.pre_op_fasting_ok ? 1 : 0,
        body.consent_signed ? 1 : 0,
        String(body.risk_level || "Baixo"),
        Number(body.estimated_price ?? 0),
        String(body.post_op_notes || "").trim()
      );

    const created = await db
      .prepare(`
        SELECT s.*, p.name AS pet_name, p.species AS pet_species, t.name AS tutor_name, t.phone AS tutor_phone
        FROM surgeries s
        JOIN pets p ON p.id = s.pet_id
        JOIN tutors t ON t.id = p.tutor_id
        WHERE s.id = ?
      `)
      .get(Number(res.lastInsertRowid));
    return jsonOk(created, 201);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao agendar cirurgia", 500);
  }
}
