import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-utils";

export async function GET() {
  try {
    const db = await getDb();
    const settings = await db.prepare("SELECT * FROM clinic_settings WHERE id = 1").get();
    return jsonOk(settings);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao carregar configurações", 500);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const db = await getDb();
    await db.prepare(`
      UPDATE clinic_settings
      SET clinic_name = ?, vet_name = ?, crmv = ?, phone = ?, address = ?, default_home_fee = ?
      WHERE id = 1
    `).run(
      String(body.clinic_name || "VetCare Consultório & Domiciliar").trim(),
      String(body.vet_name || "Dra. Mariana Costa").trim(),
      String(body.crmv || "").trim(),
      String(body.phone || "").trim(),
      String(body.address || "").trim(),
      Number(body.default_home_fee ?? 60)
    );
    const updated = await db.prepare("SELECT * FROM clinic_settings WHERE id = 1").get();
    return jsonOk(updated);
  } catch (err) {
    console.error(err);
    return jsonError("Erro ao atualizar configurações", 500);
  }
}
