import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-utils";

export async function GET(req: NextRequest) {
  try {
    const db = await getDb();
    const q = (req.nextUrl.searchParams.get("q") || "").trim();
    const tutorId = req.nextUrl.searchParams.get("tutor_id");

    let sql = `
      SELECT p.*, t.name AS tutor_name, t.phone AS tutor_phone, t.address AS tutor_address, t.neighborhood AS tutor_neighborhood
      FROM pets p
      JOIN tutors t ON t.id = p.tutor_id
      WHERE 1=1
    `;
    const params: unknown[] = [];
    if (tutorId) {
      sql += " AND p.tutor_id = ?";
      params.push(Number(tutorId));
    }
    if (q) {
      sql += " AND (p.name ILIKE ? OR p.breed ILIKE ? OR t.name ILIKE ? OR p.species ILIKE ?)";
      params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
    }
    sql += " ORDER BY p.name ASC";
    const rows = await db.prepare(sql).all(...params);
    return jsonOk(rows);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao listar pacientes", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const tutorId = Number(body.tutor_id);
    if (!name || !tutorId) return jsonError("Nome do pet e tutor são obrigatórios");

    const db = await getDb();
    const res = await db
      .prepare(`
        INSERT INTO pets (tutor_id, name, species, breed, sex, birth_date, weight_kg, coat_color, neutered, microchip, allergies, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        tutorId,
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
        String(body.notes || "").trim()
      );
    const created = await db
      .prepare(`
        SELECT p.*, t.name AS tutor_name, t.phone AS tutor_phone
        FROM pets p JOIN tutors t ON t.id = p.tutor_id
        WHERE p.id = ?
      `)
      .get(Number(res.lastInsertRowid));
    return jsonOk(created, 201);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao cadastrar paciente", 500);
  }
}
