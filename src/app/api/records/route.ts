import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk, nowLocalDateTime } from "@/lib/api-utils";

export async function GET(req: NextRequest) {
  try {
    const db = await getDb();
    const petId = req.nextUrl.searchParams.get("pet_id");
    let sql = `
      SELECT m.*, p.name AS pet_name, p.species AS pet_species, t.name AS tutor_name
      FROM medical_records m
      JOIN pets p ON p.id = m.pet_id
      JOIN tutors t ON t.id = p.tutor_id
      WHERE 1=1
    `;
    const params: unknown[] = [];
    if (petId) {
      sql += " AND m.pet_id = ?";
      params.push(Number(petId));
    }
    sql += " ORDER BY m.attended_at DESC, m.id DESC";
    return jsonOk(await db.prepare(sql).all(...params));
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao carregar prontuários", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const petId = Number(body.pet_id);
    if (!petId) return jsonError("Paciente é obrigatório");

    const db = await getDb();
    const newId = await db.transaction(async (tx) => {
      const weightKg =
        body.weight_kg !== "" && body.weight_kg !== null && body.weight_kg !== undefined ? Number(body.weight_kg) : null;
      const res = await tx
        .prepare(`
          INSERT INTO medical_records (
            pet_id, appointment_id, attended_at, modality, vet_name, weight_kg, temperature_c,
            heart_rate, respiratory_rate, mucous_membranes, anamnesis, physical_exam, diagnosis, treatment_plan, notes
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          petId,
          body.appointment_id ? Number(body.appointment_id) : null,
          String(body.attended_at || nowLocalDateTime()),
          String(body.modality || "Consultório"),
          String(body.vet_name || "Dra. Mariana Costa").trim(),
          weightKg,
          body.temperature_c !== "" && body.temperature_c !== null && body.temperature_c !== undefined
            ? Number(body.temperature_c)
            : null,
          body.heart_rate !== "" && body.heart_rate !== null && body.heart_rate !== undefined
            ? Number(body.heart_rate)
            : null,
          body.respiratory_rate !== "" && body.respiratory_rate !== null && body.respiratory_rate !== undefined
            ? Number(body.respiratory_rate)
            : null,
          String(body.mucous_membranes || "").trim(),
          String(body.anamnesis || "").trim(),
          String(body.physical_exam || "").trim(),
          String(body.diagnosis || "").trim(),
          String(body.treatment_plan || "").trim(),
          String(body.notes || "").trim()
        );

      if (weightKg !== null && !Number.isNaN(weightKg)) {
        await tx.prepare("UPDATE pets SET weight_kg = ? WHERE id = ?").run(weightKg, petId);
      }

      if (body.appointment_id) {
        await tx.prepare("UPDATE appointments SET status = 'Concluído' WHERE id = ?").run(Number(body.appointment_id));
      }
      return Number(res.lastInsertRowid);
    });

    const created = await db
      .prepare(`
        SELECT m.*, p.name AS pet_name, p.species AS pet_species, t.name AS tutor_name
        FROM medical_records m
        JOIN pets p ON p.id = m.pet_id
        JOIN tutors t ON t.id = p.tutor_id
        WHERE m.id = ?
      `)
      .get(newId);
    return jsonOk(created, 201);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao registrar atendimento clínico", 500);
  }
}
