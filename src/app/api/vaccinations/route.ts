import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk, todayLocalISO } from "@/lib/api-utils";

export async function GET(req: NextRequest) {
  try {
    const db = await getDb();
    const petId = req.nextUrl.searchParams.get("pet_id");
    let sql = `
      SELECT v.*, p.name AS pet_name, p.species AS pet_species, t.name AS tutor_name, t.phone AS tutor_phone
      FROM vaccinations v
      JOIN pets p ON p.id = v.pet_id
      JOIN tutors t ON t.id = p.tutor_id
      WHERE 1=1
    `;
    const params: unknown[] = [];
    if (petId) {
      sql += " AND v.pet_id = ?";
      params.push(Number(petId));
    }
    sql += " ORDER BY v.applied_at DESC, v.id DESC";
    return jsonOk(await db.prepare(sql).all(...params));
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao listar vacinas", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const petId = Number(body.pet_id);
    const vaccineName = String(body.vaccine_name || "").trim();
    if (!petId || !vaccineName) return jsonError("Paciente e nome da vacina são obrigatórios");

    const db = await getDb();
    const invId = body.inventory_item_id ? Number(body.inventory_item_id) : null;

    const newId = await db.transaction(async (tx) => {
      const res = await tx
        .prepare(`
          INSERT INTO vaccinations (pet_id, vaccine_name, manufacturer, batch, dose_number, applied_at, next_due_at, vet_name, inventory_item_id, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          petId,
          vaccineName,
          String(body.manufacturer || "").trim(),
          String(body.batch || "").trim(),
          String(body.dose_number || "Dose Única").trim(),
          String(body.applied_at || todayLocalISO()),
          String(body.next_due_at || "").trim(),
          String(body.vet_name || "Dra. Mariana Costa").trim(),
          invId,
          String(body.notes || "").trim()
        );

      if (invId) {
        await tx.prepare("UPDATE inventory_items SET quantity = GREATEST(0, quantity - 1), updated_at = vet_now() WHERE id = ?").run(
          invId
        );
        await tx.prepare(`
          INSERT INTO inventory_movements (item_id, type, quantity, reason, reference_id)
          VALUES (?, 'Saída', 1, ?, ?)
        `).run(invId, `Aplicação de vacina (${vaccineName})`, Number(res.lastInsertRowid));
      }
      return Number(res.lastInsertRowid);
    });

    const created = await db
      .prepare(`
        SELECT v.*, p.name AS pet_name, p.species AS pet_species, t.name AS tutor_name, t.phone AS tutor_phone
        FROM vaccinations v
        JOIN pets p ON p.id = v.pet_id
        JOIN tutors t ON t.id = p.tutor_id
        WHERE v.id = ?
      `)
      .get(newId);
    return jsonOk(created, 201);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao registrar vacinação", 500);
  }
}
