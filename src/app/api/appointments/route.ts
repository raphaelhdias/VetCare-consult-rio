import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-utils";

export async function GET(req: NextRequest) {
  try {
    const db = await getDb();
    const date = req.nextUrl.searchParams.get("date");
    const modality = req.nextUrl.searchParams.get("modality");
    const status = req.nextUrl.searchParams.get("status");

    let sql = `
      SELECT a.*, p.name AS pet_name, p.species AS pet_species,
             t.name AS tutor_name, t.phone AS tutor_phone
      FROM appointments a
      JOIN pets p ON p.id = a.pet_id
      JOIN tutors t ON t.id = a.tutor_id
      WHERE 1=1
    `;
    const params: unknown[] = [];
    if (date) {
      sql += " AND substr(a.scheduled_at, 1, 10) = ?";
      params.push(date);
    }
    if (modality && modality !== "Todos") {
      sql += " AND a.modality = ?";
      params.push(modality);
    }
    if (status && status !== "Todos") {
      sql += " AND a.status = ?";
      params.push(status);
    }
    sql += " ORDER BY a.scheduled_at ASC";
    const rows = await db.prepare(sql).all(...params);
    return jsonOk(rows);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao listar agendamentos", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const petId = Number(body.pet_id);
    const scheduledAt = String(body.scheduled_at || "").trim();
    const serviceType = String(body.service_type || "Consulta Clínica").trim();
    if (!petId || !scheduledAt) {
      return jsonError("Paciente e data/hora são obrigatórios");
    }

    const db = await getDb();
    const pet = await db
      .prepare(`
        SELECT p.id, p.tutor_id, t.address, t.neighborhood
        FROM pets p JOIN tutors t ON t.id = p.tutor_id
        WHERE p.id = ?
      `)
      .get(petId) as { id: number; tutor_id: number; address: string; neighborhood: string } | undefined;
    if (!pet) return jsonError("Paciente não encontrado", 404);

    const modality = body.modality === "Domiciliar" || serviceType === "Atendimento Domiciliar" ? "Domiciliar" : "Consultório";
    const defaultAddress = [pet.address, pet.neighborhood].filter(Boolean).join(" - ");
    const homeAddress = modality === "Domiciliar" ? String(body.home_address || defaultAddress).trim() : "";

    const res = await db
      .prepare(`
        INSERT INTO appointments (pet_id, tutor_id, service_type, modality, scheduled_at, duration_min, status, home_address, travel_fee, price, reason)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        petId,
        pet.tutor_id,
        serviceType,
        modality,
        scheduledAt,
        Number(body.duration_min ?? 30),
        String(body.status || "Agendado"),
        homeAddress,
        Number(body.travel_fee ?? 0),
        Number(body.price ?? 0),
        String(body.reason || "").trim()
      );

    const created = await db
      .prepare(`
        SELECT a.*, p.name AS pet_name, p.species AS pet_species, t.name AS tutor_name, t.phone AS tutor_phone
        FROM appointments a
        JOIN pets p ON p.id = a.pet_id
        JOIN tutors t ON t.id = a.tutor_id
        WHERE a.id = ?
      `)
      .get(Number(res.lastInsertRowid));
    return jsonOk(created, 201);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao criar agendamento", 500);
  }
}
