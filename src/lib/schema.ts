// Estrutura do banco (Postgres / Supabase).
// Mantenha este arquivo igual a supabase/schema.sql.
// As tabelas são criadas automaticamente na primeira conexão (ver db.ts).

export const SCHEMA_SQL = `
CREATE OR REPLACE FUNCTION vet_now() RETURNS TEXT
LANGUAGE sql STABLE
AS $$ SELECT to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI:SS') $$;

CREATE TABLE IF NOT EXISTS clinic_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  clinic_name TEXT NOT NULL,
  vet_name TEXT NOT NULL,
  crmv TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  default_home_fee DOUBLE PRECISION NOT NULL DEFAULT 60
);

CREATE TABLE IF NOT EXISTS tutors (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  cpf TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  cep TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  neighborhood TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  reference_point TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT vet_now()
);

CREATE TABLE IF NOT EXISTS pets (
  id SERIAL PRIMARY KEY,
  tutor_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  species TEXT NOT NULL DEFAULT 'Cão',
  breed TEXT NOT NULL DEFAULT 'SRD',
  sex TEXT NOT NULL DEFAULT 'Macho',
  birth_date TEXT NOT NULL DEFAULT '',
  weight_kg DOUBLE PRECISION,
  coat_color TEXT NOT NULL DEFAULT '',
  neutered INTEGER NOT NULL DEFAULT 0,
  microchip TEXT NOT NULL DEFAULT '',
  allergies TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT vet_now(),
  FOREIGN KEY (tutor_id) REFERENCES tutors(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS appointments (
  id SERIAL PRIMARY KEY,
  pet_id INTEGER NOT NULL,
  tutor_id INTEGER NOT NULL,
  service_type TEXT NOT NULL,
  modality TEXT NOT NULL DEFAULT 'Consultório',
  scheduled_at TEXT NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 30,
  status TEXT NOT NULL DEFAULT 'Agendado',
  home_address TEXT NOT NULL DEFAULT '',
  travel_fee DOUBLE PRECISION NOT NULL DEFAULT 0,
  price DOUBLE PRECISION NOT NULL DEFAULT 0,
  reason TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT vet_now(),
  FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE,
  FOREIGN KEY (tutor_id) REFERENCES tutors(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS medical_records (
  id SERIAL PRIMARY KEY,
  pet_id INTEGER NOT NULL,
  appointment_id INTEGER,
  attended_at TEXT NOT NULL,
  modality TEXT NOT NULL DEFAULT 'Consultório',
  vet_name TEXT NOT NULL DEFAULT '',
  weight_kg DOUBLE PRECISION,
  temperature_c DOUBLE PRECISION,
  heart_rate INTEGER,
  respiratory_rate INTEGER,
  mucous_membranes TEXT NOT NULL DEFAULT '',
  anamnesis TEXT NOT NULL DEFAULT '',
  physical_exam TEXT NOT NULL DEFAULT '',
  diagnosis TEXT NOT NULL DEFAULT '',
  treatment_plan TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT vet_now(),
  FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE,
  FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS prescriptions (
  id SERIAL PRIMARY KEY,
  pet_id INTEGER NOT NULL,
  medical_record_id INTEGER,
  issued_at TEXT NOT NULL,
  vet_name TEXT NOT NULL,
  crmv TEXT NOT NULL,
  items_json TEXT NOT NULL DEFAULT '[]',
  general_instructions TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT vet_now(),
  FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE,
  FOREIGN KEY (medical_record_id) REFERENCES medical_records(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS inventory_items (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  sku TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Medicamento',
  unit TEXT NOT NULL DEFAULT 'un',
  quantity DOUBLE PRECISION NOT NULL DEFAULT 0,
  min_quantity DOUBLE PRECISION NOT NULL DEFAULT 5,
  cost_price DOUBLE PRECISION NOT NULL DEFAULT 0,
  sale_price DOUBLE PRECISION NOT NULL DEFAULT 0,
  batch TEXT NOT NULL DEFAULT '',
  expiry_date TEXT NOT NULL DEFAULT '',
  supplier TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT vet_now()
);

CREATE TABLE IF NOT EXISTS inventory_movements (
  id SERIAL PRIMARY KEY,
  item_id INTEGER NOT NULL,
  type TEXT NOT NULL,
  quantity DOUBLE PRECISION NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  reference_id INTEGER,
  created_at TEXT NOT NULL DEFAULT vet_now(),
  FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS vaccinations (
  id SERIAL PRIMARY KEY,
  pet_id INTEGER NOT NULL,
  vaccine_name TEXT NOT NULL,
  manufacturer TEXT NOT NULL DEFAULT '',
  batch TEXT NOT NULL DEFAULT '',
  dose_number TEXT NOT NULL DEFAULT 'Dose Única',
  applied_at TEXT NOT NULL,
  next_due_at TEXT NOT NULL DEFAULT '',
  vet_name TEXT NOT NULL DEFAULT '',
  inventory_item_id INTEGER,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT vet_now(),
  FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE,
  FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS hospitalizations (
  id SERIAL PRIMARY KEY,
  pet_id INTEGER NOT NULL,
  bed_name TEXT NOT NULL DEFAULT 'Baia 01',
  admission_at TEXT NOT NULL,
  expected_discharge_at TEXT NOT NULL DEFAULT '',
  discharged_at TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Internado',
  reason TEXT NOT NULL DEFAULT '',
  protocol TEXT NOT NULL DEFAULT '',
  feeding_notes TEXT NOT NULL DEFAULT '',
  daily_rate DOUBLE PRECISION NOT NULL DEFAULT 180,
  created_at TEXT NOT NULL DEFAULT vet_now(),
  FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS hospitalization_logs (
  id SERIAL PRIMARY KEY,
  hospitalization_id INTEGER NOT NULL,
  logged_at TEXT NOT NULL,
  temperature_c DOUBLE PRECISION,
  notes TEXT NOT NULL DEFAULT '',
  medication_given TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT vet_now(),
  FOREIGN KEY (hospitalization_id) REFERENCES hospitalizations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS surgeries (
  id SERIAL PRIMARY KEY,
  pet_id INTEGER NOT NULL,
  procedure_name TEXT NOT NULL,
  scheduled_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Agendada',
  surgeon_name TEXT NOT NULL DEFAULT '',
  anesthesia_type TEXT NOT NULL DEFAULT 'Inalatória',
  pre_op_fasting_ok INTEGER NOT NULL DEFAULT 0,
  consent_signed INTEGER NOT NULL DEFAULT 0,
  risk_level TEXT NOT NULL DEFAULT 'Baixo',
  estimated_price DOUBLE PRECISION NOT NULL DEFAULT 0,
  post_op_notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT vet_now(),
  FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS financial_transactions (
  id SERIAL PRIMARY KEY,
  type TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  amount DOUBLE PRECISION NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'PIX',
  tutor_id INTEGER,
  pet_id INTEGER,
  items_json TEXT NOT NULL DEFAULT '[]',
  occurred_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pago',
  created_at TEXT NOT NULL DEFAULT vet_now(),
  FOREIGN KEY (tutor_id) REFERENCES tutors(id) ON DELETE SET NULL,
  FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE SET NULL
);

-- Bloqueia a API pública (REST) do Supabase. O app acessa o banco direto
-- pelo usuário dono das tabelas, que não é afetado pelo RLS.
ALTER TABLE clinic_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE tutors ENABLE ROW LEVEL SECURITY;
ALTER TABLE pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE vaccinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE hospitalizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE hospitalization_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE surgeries ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_transactions ENABLE ROW LEVEL SECURITY;
`;
