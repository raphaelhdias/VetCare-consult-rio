import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk, todayLocalISO } from "@/lib/api-utils";

export async function GET(req: NextRequest) {
  try {
    const db = await getDb();
    const petId = req.nextUrl.searchParams.get("pet_id");
    let sql = `
      SELECT pr.*, p.name AS pet_name, p.species AS pet_species, p.weight_kg AS pet_weight,
             t.name AS tutor_name, t.cpf AS tutor_cpf, t.address AS tutor_address
      FROM prescriptions pr
      JOIN pets p ON p.id = pr.pet_id
      JOIN tutors t ON t.id = p.tutor_id
      WHERE 1=1
    `;
    const params: unknown[] = [];
    if (petId) {
      sql += " AND pr.pet_id = ?";
      params.push(Number(petId));
    }
    sql += " ORDER BY pr.issued_at DESC, pr.id DESC";
    const rows = (await db.prepare(sql).all(...params)).map((r) => ({
      ...r,
      items: JSON.parse(String(r.items_json || "[]")),
    }));
    return jsonOk(rows);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao listar receitas", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const petId = Number(body.pet_id);
    if (!petId) return jsonError("Paciente é obrigatório");
    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length === 0) return jsonError("Adicione ao menos um medicamento à receita");

    const db = await getDb();
    const settings = await db.prepare("SELECT vet_name, crmv FROM clinic_settings WHERE id = 1").get() as
      | { vet_name: string; crmv: string }
      | undefined;

    const res = await db
      .prepare(`
        INSERT INTO prescriptions (pet_id, medical_record_id, issued_at, vet_name, crmv, items_json, general_instructions)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        petId,
        body.medical_record_id ? Number(body.medical_record_id) : null,
        String(body.issued_at || todayLocalISO()),
        String(body.vet_name || settings?.vet_name || "Dra. Mariana Costa").trim(),
        String(body.crmv || settings?.crmv || "CRMV-SP").trim(),
        JSON.stringify(items),
        String(body.general_instructions || "").trim()
      );

    const created = await db
      .prepare(`
        SELECT pr.*, p.name AS pet_name, p.species AS pet_species, p.weight_kg AS pet_weight,
               t.name AS tutor_name, t.cpf AS tutor_cpf, t.address AS tutor_address
        FROM prescriptions pr
        JOIN pets p ON p.id = pr.pet_id
        JOIN tutors t ON t.id = p.tutor_id
        WHERE pr.id = ?
      `)
      .get(Number(res.lastInsertRowid));

    return jsonOk(
      {
        ...created,
        items: JSON.parse(String(created?.items_json || "[]")),
      },
      201
    );
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao emitir receituário", 500);
  }
}
