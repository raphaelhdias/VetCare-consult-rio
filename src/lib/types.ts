export interface ClinicSettings {
  id: number;
  clinic_name: string;
  vet_name: string;
  crmv: string;
  phone: string;
  address: string;
  default_home_fee: number;
}

export interface Tutor {
  id: number;
  name: string;
  cpf: string;
  phone: string;
  email: string;
  cep: string;
  address: string;
  neighborhood: string;
  city: string;
  reference_point: string;
  notes: string;
  created_at: string;
  pets_count?: number;
}

export interface Pet {
  id: number;
  tutor_id: number;
  tutor_name?: string;
  tutor_phone?: string;
  tutor_address?: string;
  tutor_neighborhood?: string;
  name: string;
  species: string;
  breed: string;
  sex: string;
  birth_date: string;
  weight_kg: number | null;
  coat_color: string;
  neutered: number;
  microchip: string;
  allergies: string;
  notes: string;
  created_at: string;
}

export interface Appointment {
  id: number;
  pet_id: number;
  tutor_id: number;
  pet_name?: string;
  pet_species?: string;
  tutor_name?: string;
  tutor_phone?: string;
  service_type: string;
  modality: "Consultório" | "Domiciliar";
  scheduled_at: string;
  duration_min: number;
  status: "Agendado" | "Confirmado" | "Em Atendimento" | "Concluído" | "Cancelado";
  home_address: string;
  travel_fee: number;
  price: number;
  reason: string;
  created_at: string;
}

export interface MedicalRecord {
  id: number;
  pet_id: number;
  pet_name?: string;
  pet_species?: string;
  tutor_name?: string;
  appointment_id: number | null;
  attended_at: string;
  modality: "Consultório" | "Domiciliar";
  vet_name: string;
  weight_kg: number | null;
  temperature_c: number | null;
  heart_rate: number | null;
  respiratory_rate: number | null;
  mucous_membranes: string;
  anamnesis: string;
  physical_exam: string;
  diagnosis: string;
  treatment_plan: string;
  notes: string;
  created_at: string;
}

export interface PrescriptionItem {
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  route: string;
  instructions: string;
}

export interface Prescription {
  id: number;
  pet_id: number;
  pet_name?: string;
  pet_species?: string;
  pet_weight?: number | null;
  tutor_name?: string;
  tutor_cpf?: string;
  tutor_address?: string;
  medical_record_id: number | null;
  issued_at: string;
  vet_name: string;
  crmv: string;
  items_json: string;
  items?: PrescriptionItem[];
  general_instructions: string;
  created_at: string;
}

export interface Vaccination {
  id: number;
  pet_id: number;
  pet_name?: string;
  pet_species?: string;
  tutor_name?: string;
  tutor_phone?: string;
  vaccine_name: string;
  manufacturer: string;
  batch: string;
  dose_number: string;
  applied_at: string;
  next_due_at: string;
  vet_name: string;
  inventory_item_id: number | null;
  notes: string;
  created_at: string;
}

export interface InventoryItem {
  id: number;
  name: string;
  sku: string;
  category: string;
  unit: string;
  quantity: number;
  min_quantity: number;
  cost_price: number;
  sale_price: number;
  batch: string;
  expiry_date: string;
  supplier: string;
  notes: string;
  updated_at: string;
}

export interface InventoryMovement {
  id: number;
  item_id: number;
  item_name?: string;
  type: "Entrada" | "Saída" | "Ajuste";
  quantity: number;
  reason: string;
  reference_id: number | null;
  created_at: string;
}

export interface Hospitalization {
  id: number;
  pet_id: number;
  pet_name?: string;
  pet_species?: string;
  pet_weight?: number | null;
  tutor_name?: string;
  tutor_phone?: string;
  bed_name: string;
  admission_at: string;
  expected_discharge_at: string;
  discharged_at: string;
  status: "Internado" | "Em Observação" | "Alta" | "Óbito";
  reason: string;
  protocol: string;
  feeding_notes: string;
  daily_rate: number;
  created_at: string;
}

export interface HospitalizationLog {
  id: number;
  hospitalization_id: number;
  logged_at: string;
  temperature_c: number | null;
  notes: string;
  medication_given: string;
  author: string;
  created_at: string;
}

export interface Surgery {
  id: number;
  pet_id: number;
  pet_name?: string;
  pet_species?: string;
  tutor_name?: string;
  tutor_phone?: string;
  procedure_name: string;
  scheduled_at: string;
  status: "Agendada" | "Em Preparo" | "Em Andamento" | "Concluída" | "Cancelada";
  surgeon_name: string;
  anesthesia_type: string;
  pre_op_fasting_ok: number;
  consent_signed: number;
  risk_level: "Baixo" | "Moderado" | "Alto";
  estimated_price: number;
  post_op_notes: string;
  created_at: string;
}

export interface FinancialItem {
  inventory_item_id?: number | null;
  name: string;
  qty: number;
  unit_price: number;
}

export interface FinancialTransaction {
  id: number;
  type: "Entrada" | "Saída";
  category: string;
  description: string;
  amount: number;
  payment_method: string;
  tutor_id: number | null;
  pet_id: number | null;
  tutor_name?: string;
  pet_name?: string;
  items_json: string;
  items?: FinancialItem[];
  occurred_at: string;
  status: "Pago" | "Pendente";
  created_at: string;
}
