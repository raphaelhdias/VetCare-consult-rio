import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-utils";

export async function GET(req: NextRequest) {
  try {
    const db = await getDb();
    const q = (req.nextUrl.searchParams.get("q") || "").trim();
    const rows = q
      ? await db
          .prepare(`
            SELECT t.*, (SELECT COUNT(*) FROM pets p WHERE p.tutor_id = t.id) AS pets_count
            FROM tutors t
            WHERE t.name ILIKE ? OR t.phone ILIKE ? OR t.cpf ILIKE ? OR t.neighborhood ILIKE ?
            ORDER BY t.name ASC
          `)
          .all(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`)
      : await db
          .prepare(`
            SELECT t.*, (SELECT COUNT(*) FROM pets p WHERE p.tutor_id = t.id) AS pets_count
            FROM tutors t
            ORDER BY t.name ASC
          `)
          .all();
    return jsonOk(rows);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao listar tutores", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) return jsonError("Nome do tutor é obrigatório");

    const db = await getDb();
    const res = await db
      .prepare(`
        INSERT INTO tutors (name, cpf, phone, email, cep, address, neighborhood, city, reference_point, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        name,
        String(body.cpf || "").trim(),
        String(body.phone || "").trim(),
        String(body.email || "").trim(),
        String(body.cep || "").trim(),
        String(body.address || "").trim(),
        String(body.neighborhood || "").trim(),
        String(body.city || "").trim(),
        String(body.reference_point || "").trim(),
        String(body.notes || "").trim()
      );
    const created = await db.prepare("SELECT * FROM tutors WHERE id = ?").get(Number(res.lastInsertRowid));
    return jsonOk(created, 201);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao cadastrar tutor", 500);
  }
}
