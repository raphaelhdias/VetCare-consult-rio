import { getDb } from "@/lib/db";
import { jsonError, jsonOk, localDateOffset, todayLocalISO } from "@/lib/api-utils";

export async function GET() {
  try {
    const db = await getDb();
    const today = todayLocalISO();
    const monthPrefix = today.slice(0, 7);

    const next15 = localDateOffset(15);
    const next30 = localDateOffset(30);

    const settings = await db.prepare("SELECT * FROM clinic_settings WHERE id = 1").get();

    const todayAppointments = await db
      .prepare(`
        SELECT a.*, p.name AS pet_name, p.species AS pet_species, t.name AS tutor_name, t.phone AS tutor_phone
        FROM appointments a
        JOIN pets p ON p.id = a.pet_id
        JOIN tutors t ON t.id = a.tutor_id
        WHERE substr(a.scheduled_at, 1, 10) = ? AND a.status != 'Cancelado'
        ORDER BY a.scheduled_at ASC
      `)
      .all(today);

    const lowStockItems = await db
      .prepare(`
        SELECT * FROM inventory_items
        WHERE quantity <= min_quantity
           OR (expiry_date != '' AND expiry_date <= ?)
        ORDER BY quantity ASC, id ASC
      `)
      .all(next30);

    const vaccineAlerts = await db
      .prepare(`
        SELECT v.*, p.name AS pet_name, p.species AS pet_species, t.name AS tutor_name, t.phone AS tutor_phone
        FROM vaccinations v
        JOIN pets p ON p.id = v.pet_id
        JOIN tutors t ON t.id = p.tutor_id
        WHERE v.next_due_at != '' AND v.next_due_at <= ?
        ORDER BY v.next_due_at ASC
      `)
      .all(next15);

    const activeHospitalizations = await db
      .prepare(`
        SELECT h.*, p.name AS pet_name, p.species AS pet_species, p.weight_kg AS pet_weight, t.name AS tutor_name, t.phone AS tutor_phone
        FROM hospitalizations h
        JOIN pets p ON p.id = h.pet_id
        JOIN tutors t ON t.id = p.tutor_id
        WHERE h.status IN ('Internado', 'Em Observação')
        ORDER BY h.admission_at DESC
      `)
      .all();

    const upcomingSurgeries = await db
      .prepare(`
        SELECT s.*, p.name AS pet_name, p.species AS pet_species, t.name AS tutor_name
        FROM surgeries s
        JOIN pets p ON p.id = s.pet_id
        JOIN tutors t ON t.id = p.tutor_id
        WHERE s.status IN ('Agendada', 'Em Preparo', 'Em Andamento')
        ORDER BY s.scheduled_at ASC
        LIMIT 8
      `)
      .all();

    const todayFin = await db
      .prepare(`
        SELECT
          COALESCE(SUM(CASE WHEN type = 'Entrada' AND status = 'Pago' THEN amount ELSE 0 END), 0) AS income,
          COALESCE(SUM(CASE WHEN type = 'Saída' AND status = 'Pago' THEN amount ELSE 0 END), 0) AS expense
        FROM financial_transactions
        WHERE substr(occurred_at, 1, 10) = ?
      `)
      .get(today) as { income: number; expense: number };

    const monthFin = await db
      .prepare(`
        SELECT
          COALESCE(SUM(CASE WHEN type = 'Entrada' AND status = 'Pago' THEN amount ELSE 0 END), 0) AS income,
          COALESCE(SUM(CASE WHEN type = 'Saída' AND status = 'Pago' THEN amount ELSE 0 END), 0) AS expense
        FROM financial_transactions
        WHERE substr(occurred_at, 1, 7) = ?
      `)
      .get(monthPrefix) as { income: number; expense: number };

    const counts = await db
      .prepare(`
        SELECT
          (SELECT COUNT(*) FROM tutors) AS tutors,
          (SELECT COUNT(*) FROM pets) AS pets
      `)
      .get() as { tutors: number; pets: number };

    return jsonOk({
      today,
      settings,
      counts,
      todayAppointments,
      lowStockItems,
      vaccineAlerts,
      activeHospitalizations,
      upcomingSurgeries,
      financial: {
        todayIncome: Number(todayFin?.income ?? 0),
        todayExpense: Number(todayFin?.expense ?? 0),
        monthIncome: Number(monthFin?.income ?? 0),
        monthExpense: Number(monthFin?.expense ?? 0),
      },
    });
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao carregar painel inicial", 500);
  }
}
