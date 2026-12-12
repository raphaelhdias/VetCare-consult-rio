import type { Db } from "./db";
import { localDateOffset } from "./api-utils";

export async function seedDatabase(db: Db) {
  const existing = await db.prepare("SELECT COUNT(*) as total FROM clinic_settings").get() as { total: number } | undefined;
  if (existing && Number(existing.total) > 0) {
    return;
  }

  const today = localDateOffset(0);
  const yesterday = localDateOffset(-1);
  const tomorrow = localDateOffset(1);
  const in5Days = localDateOffset(5);
  const in10Days = localDateOffset(10);
  const past5Days = localDateOffset(-5);
  const monthsAgo11 = localDateOffset(-335);

  {
    await db.prepare(`
      INSERT INTO clinic_settings (id, clinic_name, vet_name, crmv, phone, address, default_home_fee)
      VALUES (1, ?, ?, ?, ?, ?, ?)
    `).run(
      "VetCare Consultório & Domiciliar",
      "Dra. Mariana Costa",
      "CRMV-SP 48210",
      "(11) 98452-3310",
      "Rua das Acácias, 245 - Jardim Paulista, São Paulo/SP",
      60
    );

    const insertTutor = db.prepare(`
      INSERT INTO tutors (name, cpf, phone, email, cep, address, neighborhood, city, reference_point, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const t1 = Number(
      (await insertTutor.run(
        "Ana Paula Ferreira",
        "321.654.987-00",
        "(11) 99123-4567",
        "ana.ferreira@email.com",
        "01415-001",
        "Rua Bela Cintra, 880, Apto 42",
        "Consolação",
        "São Paulo",
        "Prédio esquina com padaria, interfone 42",
        "Prefere atendimento domiciliar no período da manhã"
      )).lastInsertRowid
    );

    const t2 = Number(
      (await insertTutor.run(
        "Carlos Eduardo Mendes",
        "458.112.339-14",
        "(11) 98765-2211",
        "carlos.mendes@email.com",
        "04538-132",
        "Av. Faria Lima, 1520, Casa 3",
        "Pinheiros",
        "São Paulo",
        "Portão verde ao lado do estacionamento",
        "Tutor pontual; Thor fica agitado com outros cães"
      )).lastInsertRowid
    );

    const t3 = Number(
      (await insertTutor.run(
        "Juliana Ribeiro Santos",
        "289.774.510-88",
        "(11) 97410-8899",
        "juliana.santos@email.com",
        "05424-010",
        "Rua Cardeal Arcoverde, 412",
        "Pinheiros",
        "São Paulo",
        "Casa térrea com muro branco",
        "Possui 2 gatos resgatados"
      )).lastInsertRowid
    );

    const t4 = Number(
      (await insertTutor.run(
        "Roberto Almeida",
        "195.332.840-55",
        "(11) 96320-1144",
        "roberto.almeida@email.com",
        "01310-200",
        "Rua Pamplona, 610, Apto 91",
        "Jardim Paulista",
        "São Paulo",
        "Condomínio Villa Flora",
        ""
      )).lastInsertRowid
    );

    const insertPet = db.prepare(`
      INSERT INTO pets (tutor_id, name, species, breed, sex, birth_date, weight_kg, coat_color, neutered, microchip, allergies, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const p1 = Number(
      (await insertPet.run(t1, "Luna", "Cão", "Shih-tzu", "Fêmea", "2021-05-14", 6.4, "Branca e Dourada", 1, "985112004512345", "Dipirona (vômito leve)", "Dócil, aceita bem manipulação domiciliar")).lastInsertRowid
    );
    const p2 = Number(
      (await insertPet.run(t2, "Thor", "Cão", "Golden Retriever", "Macho", "2019-09-20", 32.5, "Dourado", 1, "985112004599881", "Nenhuma conhecida", "Agitação leve na recepção")).lastInsertRowid
    );
    const p3 = Number(
      (await insertPet.run(t3, "Mia", "Gato", "SRD (Siamês Mix)", "Fêmea", "2023-02-10", 3.8, "Seal Point", 1, "", "Nenhuma conhecida", "Melhor examinar dentro da caixa de transporte aberta")).lastInsertRowid
    );
    const p4 = Number(
      (await insertPet.run(t3, "Bento", "Gato", "SRD", "Macho", "2024-06-05", 4.1, "Laranja Tigrado", 0, "", "Nenhuma conhecida", "Em preparo para orquiectomia")).lastInsertRowid
    );
    const p5 = Number(
      (await insertPet.run(t4, "Pipoca", "Cão", "Poodle Toy", "Fêmea", "2017-11-02", 4.9, "Branca", 1, "", "Sulfa", "Sopro cardíaco grau II em acompanhamento")).lastInsertRowid
    );

    // Inventory items (medicines, vaccines, supplies, pet shop)
    const insertInv = db.prepare(`
      INSERT INTO inventory_items (name, sku, category, unit, quantity, min_quantity, cost_price, sale_price, batch, expiry_date, supplier, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const i1 = Number(
      (await insertInv.run("Vacina V10 Polivalente (Vanguard Plus)", "VAC-V10", "Vacina", "dose", 14, 6, 38.0, 110.0, "LT-2026A", localDateOffset(120), "Zoetis Distribuidora", "Manter refrigerada 2°C a 8°C")).lastInsertRowid
    );
    const i2 = Number(
      (await insertInv.run("Vacina Antirrábica (Rabisin)", "VAC-RAB", "Vacina", "dose", 4, 8, 22.0, 80.0, "RB-9942", localDateOffset(90), "Boehringer", "Estoque abaixo do mínimo - repor")).lastInsertRowid
    );
    const i3 = Number(
      (await insertInv.run("Vacina Quádrupla Felina (V4)", "VAC-V4", "Vacina", "dose", 9, 5, 42.0, 120.0, "FEL-410", localDateOffset(140), "Zoetis Distribuidora", "Uso exclusivo felinos")).lastInsertRowid
    );
    const i4 = Number(
      (await insertInv.run("Meloxicam 0,5mg (Comprimidos cx/10)", "MED-MEL05", "Medicamento", "cx", 3, 5, 18.5, 42.0, "MX-2201", localDateOffset(25), "Ourofino", "Validade próxima e estoque baixo")).lastInsertRowid
    );
    await insertInv.run("Amoxicilina + Clavulanato 250mg", "MED-AMX250", "Medicamento", "cx", 11, 4, 29.0, 68.0, "AM-8821", localDateOffset(240), "Agener União", "Antibiótico amplo espectro");
    await insertInv.run("Shampoo Clorexidina 2% 500ml", "HIG-CLO2", "Higiene", "frasco", 6, 3, 35.0, 89.0, "SH-104", localDateOffset(300), "Vetnil", "Uso em banho terapêutico e venda PDV");
    const i7 = Number(
      (await insertInv.run("Antipulgas Simparic 5 a 10kg (1 comp)", "PET-SIMP10", "Pet Shop / Ração", "un", 8, 4, 54.0, 115.0, "SP-773", localDateOffset(365), "Zoetis Distribuidora", "Alta saída no consultório e domicílio")).lastInsertRowid
    );
    await insertInv.run("Seringa 3ml com Agulha 25x7 (cx/100)", "INS-SER3", "Insumo", "cx", 2, 3, 28.0, 0, "SR-331", localDateOffset(500), "MedVet", "Uso clínico interno");

    const insertMove = db.prepare(`
      INSERT INTO inventory_movements (item_id, type, quantity, reason, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    await insertMove.run(i1, "Entrada", 15, "Compra inicial de estoque", `${past5Days} 09:00`);
    await insertMove.run(i1, "Saída", 1, "Aplicação em paciente", `${yesterday} 15:20`);
    await insertMove.run(i4, "Entrada", 5, "Reposição farmácia", `${past5Days} 09:15`);

    // Appointments (Today, Tomorrow, Yesterday)
    const insertAppt = db.prepare(`
      INSERT INTO appointments (pet_id, tutor_id, service_type, modality, scheduled_at, duration_min, status, home_address, travel_fee, price, reason)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const a1 = Number(
      (await insertAppt.run(
        p1, t1, "Atendimento Domiciliar", "Domiciliar", `${today}T09:30`, 45, "Confirmado",
        "Rua Bela Cintra, 880, Apto 42 - Consolação", 60, 180,
        "Otite recorrente e avaliação dermatológica em domicílio"
      )).lastInsertRowid
    );
    await insertAppt.run(
      p2, t2, "Consulta Clínica", "Consultório", `${today}T11:00`, 30, "Agendado",
      "", 0, 160,
      "Check-up anual e renovação de antipulgas"
    );
    await insertAppt.run(
      p5, t4, "Atendimento Domiciliar", "Domiciliar", `${today}T14:30`, 45, "Agendado",
      "Rua Pamplona, 610, Apto 91 - Jardim Paulista", 60, 160,
      "Acompanhamento cardiológico e aferição de pressão"
    );
    await insertAppt.run(
      p1, t1, "Banho e Tosa", "Consultório", `${today}T16:00`, 90, "Agendado",
      "", 0, 95,
      "Banho terapêutico com clorexidina + tosa higiênica"
    );
    await insertAppt.run(
      p3, t3, "Vacinação", "Consultório", `${tomorrow}T10:00`, 30, "Confirmado",
      "", 0, 120,
      "Reforço anual V4 felina"
    );
    await insertAppt.run(
      p2, t2, "Vacinação", "Consultório", `${yesterday}T15:00`, 30, "Concluído",
      "", 0, 110,
      "Reforço V10 anual concluído"
    );

    // Medical records
    const insertRec = db.prepare(`
      INSERT INTO medical_records (pet_id, appointment_id, attended_at, modality, vet_name, weight_kg, temperature_c, heart_rate, respiratory_rate, mucous_membranes, anamnesis, physical_exam, diagnosis, treatment_plan, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const mr1 = Number(
      (await insertRec.run(
        p1, a1, `${past5Days}T10:00`, "Domiciliar", "Dra. Mariana Costa", 6.4, 38.6, 118, 26, "Normocoradas (róseas)",
        "Tutora relata prurido intenso em orelha esquerda há 3 dias, balançando a cabeça.",
        "Eritema e secreção ceruminosa amarronzada em conduto auditivo esquerdo. Demais parâmetros normais.",
        "Otite externa ceruminosa leve à esquerda",
        "Limpeza otológica com solução ceruminolítica + Otodem Plus por 7 dias.",
        "Retorno domiciliar agendado para reavaliação."
      )).lastInsertRowid
    );

    await insertRec.run(
      p5, null, `${yesterday}T11:20`, "Consultório", "Dra. Mariana Costa", 4.9, 38.4, 132, 28, "Normocoradas, TPC < 2s",
      "Controle semestral de cardiopatia leve. Tutora relata boa disposição e apetite preservado.",
      "Ausculta com sopro sistólico grau II/VI em foco mitral, sem crepitações pulmonares.",
      "Doença valvar mitral crônica estágio B1 (estável)",
      "Manter dieta controlada em sódio e reavaliação ecocardiográfica em 6 meses.",
      "Evitar estresse térmico."
    );

    // Prescriptions
    await db.prepare(`
      INSERT INTO prescriptions (pet_id, medical_record_id, issued_at, vet_name, crmv, items_json, general_instructions)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      p1,
      mr1,
      `${past5Days}`,
      "Dra. Mariana Costa",
      "CRMV-SP 48210",
      JSON.stringify([
        {
          medication: "Otodem Plus (Solução Otológica)",
          dosage: "4 gotas no ouvido esquerdo",
          frequency: "A cada 12 horas",
          duration: "7 dias",
          route: "Uso Otológico",
          instructions: "Limpar o excesso de secreção externa com gaze antes da aplicação e massagear a base da orelha."
        },
        {
          medication: "Prednisolona 5mg",
          dosage: "1/2 comprimido (2,5mg)",
          frequency: "A cada 24 horas (pela manhã)",
          duration: "4 dias",
          route: "Uso Oral",
          instructions: "Administrar junto ou logo após a alimentação."
        }
      ]),
      "Não molhar as orelhas durante o banho. Retornar em caso de dor intensa ou perda de apetite."
    );

    // Vaccinations (one overdue, one due soon, one up-to-date)
    const insertVac = db.prepare(`
      INSERT INTO vaccinations (pet_id, vaccine_name, manufacturer, batch, dose_number, applied_at, next_due_at, vet_name, inventory_item_id, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    await insertVac.run(p2, "V10 Polivalente", "Zoetis (Vanguard Plus)", "LT-2026A", "Reforço Anual", yesterday, localDateOffset(364), "Dra. Mariana Costa", i1, "Aplicada sem intercorrências");
    await insertVac.run(p3, "Quádrupla Felina (V4)", "Zoetis", "FEL-301", "Reforço Anual", monthsAgo11, in5Days, "Dra. Mariana Costa", i3, "Reforço vence em 5 dias");
    await insertVac.run(p1, "Antirrábica", "Boehringer (Rabisin)", "RB-8820", "Reforço Anual", monthsAgo11, past5Days, "Dra. Mariana Costa", i2, "Vacina atrasada - contatar tutora");
    await insertVac.run(p5, "Gripe Canina (Tosse dos Canis)", "MSD", "GR-112", "Reforço Anual", monthsAgo11, in10Days, "Dra. Mariana Costa", null, "Reforço em 10 dias");

    // Hospitalization / Observation
    const insertHosp = db.prepare(`
      INSERT INTO hospitalizations (pet_id, bed_name, admission_at, expected_discharge_at, discharged_at, status, reason, protocol, feeding_notes, daily_rate)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const h1 = Number(
      (await insertHosp.run(
        p4,
        "Gatário 01 - Observação",
        `${today}T08:00`,
        `${today}T18:00`,
        "",
        "Em Observação",
        "Internação curta para jejum e preparo pré-cirúrgico (orquiectomia eletiva)",
        "Jejum alimentar 8h, acesso venoso periférico com Ringer Lactato 5ml/kg/h se necessário.",
        "Jejum sólido até liberação pós-anestésica.",
        140
      )).lastInsertRowid
    );

    await db.prepare(`
      INSERT INTO hospitalization_logs (hospitalization_id, logged_at, temperature_c, notes, medication_given, author)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      h1,
      `${today}T08:30`,
      38.5,
      "Paciente tranquilo no gatário, mucosas normocoradas, hidratado.",
      "Medicação pré-anestésica prevista para 13:30",
      "Dra. Mariana Costa"
    );

    // Surgeries
    await db.prepare(`
      INSERT INTO surgeries (pet_id, procedure_name, scheduled_at, status, surgeon_name, anesthesia_type, pre_op_fasting_ok, consent_signed, risk_level, estimated_price, post_op_notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      p4,
      "Orquiectomia Eletiva (Castração Felina)",
      `${today}T14:00`,
      "Em Preparo",
      "Dra. Mariana Costa",
      "Dissociativa + Inalatória",
      1,
      1,
      "Baixo",
      420,
      "Aguardando horário do procedimento no período da tarde."
    );

    await db.prepare(`
      INSERT INTO surgeries (pet_id, procedure_name, scheduled_at, status, surgeon_name, anesthesia_type, pre_op_fasting_ok, consent_signed, risk_level, estimated_price, post_op_notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      p1,
      "Tartarectomia (Limpeza Periodontal)",
      `${in5Days}T09:00`,
      "Agendada",
      "Dra. Mariana Costa",
      "Inalatória com intubação",
      0,
      0,
      "Baixo",
      650,
      "Solicitado hemograma e bioquímico pré-operatório."
    );

    // Financial transactions
    const insertFin = db.prepare(`
      INSERT INTO financial_transactions (type, category, description, amount, payment_method, tutor_id, pet_id, items_json, occurred_at, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    await insertFin.run(
      "Entrada",
      "Vacinação",
      "Vacina V10 + Aplicação - Thor",
      110,
      "PIX",
      t2,
      p2,
      JSON.stringify([{ inventory_item_id: i1, name: "Vacina V10 Polivalente (Vanguard Plus)", qty: 1, unit_price: 110 }]),
      `${yesterday}T15:30`,
      "Pago"
    );
    await insertFin.run(
      "Entrada",
      "Atendimento Domiciliar",
      "Consulta Domiciliar + Taxa de Deslocamento - Luna",
      240,
      "Cartão Crédito",
      t1,
      p1,
      JSON.stringify([
        { name: "Consulta Clínica", qty: 1, unit_price: 180 },
        { name: "Taxa de Deslocamento Domiciliar", qty: 1, unit_price: 60 }
      ]),
      `${today}T09:15`,
      "Pago"
    );
    await insertFin.run(
      "Entrada",
      "Venda PDV",
      "Simparic 5 a 10kg - Pipoca",
      115,
      "PIX",
      t4,
      p5,
      JSON.stringify([{ inventory_item_id: i7, name: "Antipulgas Simparic 5 a 10kg (1 comp)", qty: 1, unit_price: 115 }]),
      `${today}T10:05`,
      "Pago"
    );
    await insertFin.run(
      "Saída",
      "Fornecedor / Estoque",
      "Reposição de seringas e insumos clínicos",
      145,
      "Transferência",
      null,
      null,
      "[]",
      `${yesterday}T17:00`,
      "Pago"
    );

  }
}
