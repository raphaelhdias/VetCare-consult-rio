"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  FileHeart,
  FileText,
  Plus,
  Printer,
  Syringe,
  Trash2,
} from "lucide-react";
import type {
  ClinicSettings,
  InventoryItem,
  MedicalRecord,
  Pet,
  Prescription,
  PrescriptionItem,
  Vaccination,
} from "@/lib/types";
import { formatDateBR, formatDateTimeBR, nowInputDateTime, todayInputDate } from "@/lib/format";

function ProntuarioContent() {
  const searchParams = useSearchParams();
  const initialPetId = searchParams.get("petId") || "";
  const appointmentId = searchParams.get("appointmentId") || "";

  const [pets, setPets] = useState<Pet[]>([]);
  const [selectedPetId, setSelectedPetId] = useState(initialPetId);
  const [tab, setTab] = useState<"records" | "vaccines" | "prescriptions">("records");

  const [settings, setSettings] = useState<ClinicSettings | null>(null);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [vaccines, setVaccines] = useState<Vaccination[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [vaccineStock, setVaccineStock] = useState<InventoryItem[]>([]);
  const [printingRx, setPrintingRx] = useState<Prescription | null>(null);

  const [recordForm, setRecordForm] = useState({
    attended_at: nowInputDateTime(),
    modality: "Consultório" as "Consultório" | "Domiciliar",
    weight_kg: "",
    temperature_c: "",
    heart_rate: "",
    respiratory_rate: "",
    mucous_membranes: "Normocoradas",
    anamnesis: "",
    physical_exam: "",
    diagnosis: "",
    treatment_plan: "",
    notes: "",
  });

  const [vacForm, setVacForm] = useState({
    vaccine_name: "",
    manufacturer: "",
    batch: "",
    dose_number: "Reforço Anual",
    applied_at: todayInputDate(),
    next_due_at: "",
    inventory_item_id: "",
    notes: "",
  });

  const [rxItems, setRxItems] = useState<PrescriptionItem[]>([
    { medication: "", dosage: "", frequency: "", duration: "", route: "Uso Oral", instructions: "" },
  ]);
  const [rxNotes, setRxNotes] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/pets").then((r) => r.json()),
      fetch("/api/settings").then((r) => r.json()),
      fetch("/api/inventory?category=Vacina").then((r) => r.json()),
    ]).then(([pData, sData, invData]) => {
      setPets(pData);
      setSettings(sData);
      setVaccineStock(invData.items || []);
      if (!selectedPetId && pData.length > 0) {
        setSelectedPetId(String(pData[0].id));
      }
    });
  }, [selectedPetId]);

  const loadPetClinicalData = useCallback(async () => {
    if (!selectedPetId) return;
    const [rRes, vRes, rxRes] = await Promise.all([
      fetch(`/api/records?pet_id=${selectedPetId}`),
      fetch(`/api/vaccinations?pet_id=${selectedPetId}`),
      fetch(`/api/prescriptions?pet_id=${selectedPetId}`),
    ]);
    setRecords(await rRes.json());
    setVaccines(await vRes.json());
    const rxList = await rxRes.json();
    setPrescriptions(rxList);
    if (rxList.length > 0) setPrintingRx(rxList[0]);
    else setPrintingRx(null);
  }, [selectedPetId]);

  useEffect(() => {
    if (!selectedPetId) return;
    let active = true;
    Promise.all([
      fetch(`/api/records?pet_id=${selectedPetId}`).then((r) => r.json()),
      fetch(`/api/vaccinations?pet_id=${selectedPetId}`).then((r) => r.json()),
      fetch(`/api/prescriptions?pet_id=${selectedPetId}`).then((r) => r.json()),
    ]).then(([rData, vData, rxList]) => {
      if (!active) return;
      setRecords(rData);
      setVaccines(vData);
      setPrescriptions(rxList);
      setPrintingRx(rxList.length > 0 ? rxList[0] : null);
    });
    return () => {
      active = false;
    };
  }, [selectedPetId]);

  const selectedPet = pets.find((p) => String(p.id) === selectedPetId);

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPetId) return;
    const res = await fetch("/api/records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...recordForm,
        pet_id: Number(selectedPetId),
        appointment_id: appointmentId ? Number(appointmentId) : null,
        vet_name: settings?.vet_name || "Dra. Mariana Costa",
      }),
    });
    if (res.ok) {
      setRecordForm({
        attended_at: nowInputDateTime(),
        modality: "Consultório",
        weight_kg: "",
        temperature_c: "",
        heart_rate: "",
        respiratory_rate: "",
        mucous_membranes: "Normocoradas",
        anamnesis: "",
        physical_exam: "",
        diagnosis: "",
        treatment_plan: "",
        notes: "",
      });
      loadPetClinicalData();
    }
  };

  const handleCreateVaccine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPetId) return;
    const res = await fetch("/api/vaccinations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...vacForm,
        pet_id: Number(selectedPetId),
        vet_name: settings?.vet_name || "Dra. Mariana Costa",
        inventory_item_id: vacForm.inventory_item_id ? Number(vacForm.inventory_item_id) : null,
      }),
    });
    if (res.ok) {
      setVacForm({
        vaccine_name: "",
        manufacturer: "",
        batch: "",
        dose_number: "Reforço Anual",
        applied_at: todayInputDate(),
        next_due_at: "",
        inventory_item_id: "",
        notes: "",
      });
      loadPetClinicalData();
    }
  };

  const handleSelectStockVaccine = (invId: string) => {
    const item = vaccineStock.find((v) => String(v.id) === invId);
    setVacForm((prev) => ({
      ...prev,
      inventory_item_id: invId,
      vaccine_name: item ? item.name : prev.vaccine_name,
      batch: item ? item.batch : prev.batch,
      manufacturer: item ? item.supplier : prev.manufacturer,
    }));
  };

  const handleCreatePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPetId) return;
    const validItems = rxItems.filter((i) => i.medication.trim() !== "");
    if (validItems.length === 0) return;

    const res = await fetch("/api/prescriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pet_id: Number(selectedPetId),
        issued_at: todayInputDate(),
        vet_name: settings?.vet_name,
        crmv: settings?.crmv,
        items: validItems,
        general_instructions: rxNotes,
      }),
    });
    if (res.ok) {
      const created = await res.json();
      setRxItems([{ medication: "", dosage: "", frequency: "", duration: "", route: "Uso Oral", instructions: "" }]);
      setRxNotes("");
      await loadPetClinicalData();
      setPrintingRx(created);
    }
  };

  const today = todayInputDate();

  return (
    <div className="space-y-6">
      {/* Header & Pet Selector */}
      <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Prontuário, Vacinas & Receituário</h1>
          <p className="text-sm text-slate-500">
            Histórico clínico completo, carteira vacinal com baixa em estoque e receita imprimível.
          </p>
        </div>

        <div className="w-full md:w-80">
          <select
            value={selectedPetId}
            onChange={(e) => setSelectedPetId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium"
          >
            {pets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.species}) — Tutor: {p.tutor_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Patient Banner */}
      {selectedPet && (
        <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-bold text-lg text-slate-900">{selectedPet.name}</span>
            <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 text-xs font-semibold">
              {selectedPet.species} • {selectedPet.breed}
            </span>
            <span className="text-slate-600">
              Peso atual: <strong>{selectedPet.weight_kg ? `${selectedPet.weight_kg} kg` : "—"}</strong>
            </span>
            <span className="text-slate-600">
              Tutor: <strong>{selectedPet.tutor_name}</strong> ({selectedPet.tutor_phone})
            </span>
          </div>
          {selectedPet.allergies && selectedPet.allergies !== "Nenhuma conhecida" && (
            <span className="px-3 py-1 rounded-lg bg-rose-100 text-rose-800 text-xs font-bold">
              Alergia: {selectedPet.allergies}
            </span>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="no-print flex gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setTab("records")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold ${
            tab === "records" ? "bg-teal-600 text-white" : "bg-white text-slate-600 border border-slate-200"
          }`}
        >
          <FileHeart className="h-4 w-4" /> Prontuário ({records.length})
        </button>
        <button
          onClick={() => setTab("vaccines")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold ${
            tab === "vaccines" ? "bg-teal-600 text-white" : "bg-white text-slate-600 border border-slate-200"
          }`}
        >
          <Syringe className="h-4 w-4" /> Vacinas ({vaccines.length})
        </button>
        <button
          onClick={() => setTab("prescriptions")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold ${
            tab === "prescriptions" ? "bg-teal-600 text-white" : "bg-white text-slate-600 border border-slate-200"
          }`}
        >
          <FileText className="h-4 w-4" /> Receituário ({prescriptions.length})
        </button>
      </div>

      {/* TAB 1: MEDICAL RECORDS */}
      {tab === "records" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleCreateRecord} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="font-bold text-slate-900">Registrar Novo Atendimento</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Data/Hora</label>
                <input
                  type="datetime-local"
                  value={recordForm.attended_at}
                  onChange={(e) => setRecordForm({ ...recordForm, attended_at: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Modalidade</label>
                <select
                  value={recordForm.modality}
                  onChange={(e) =>
                    setRecordForm({ ...recordForm, modality: e.target.value as "Consultório" | "Domiciliar" })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="Consultório">Consultório</option>
                  <option value="Domiciliar">Domiciliar</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Peso (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={recordForm.weight_kg}
                  onChange={(e) => setRecordForm({ ...recordForm, weight_kg: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Temp (°C)</label>
                <input
                  type="number"
                  step="0.1"
                  value={recordForm.temperature_c}
                  onChange={(e) => setRecordForm({ ...recordForm, temperature_c: e.target.value })}
                  placeholder="38.5"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">FC (bpm)</label>
                <input
                  type="number"
                  value={recordForm.heart_rate}
                  onChange={(e) => setRecordForm({ ...recordForm, heart_rate: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">FR (mpm)</label>
                <input
                  type="number"
                  value={recordForm.respiratory_rate}
                  onChange={(e) => setRecordForm({ ...recordForm, respiratory_rate: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Anamnese / Queixa</label>
              <textarea
                rows={2}
                required
                value={recordForm.anamnesis}
                onChange={(e) => setRecordForm({ ...recordForm, anamnesis: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Exame Físico</label>
              <textarea
                rows={2}
                value={recordForm.physical_exam}
                onChange={(e) => setRecordForm({ ...recordForm, physical_exam: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Suspeita / Diagnóstico</label>
              <input
                value={recordForm.diagnosis}
                onChange={(e) => setRecordForm({ ...recordForm, diagnosis: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Conduta / Tratamento</label>
              <textarea
                rows={2}
                value={recordForm.treatment_plan}
                onChange={(e) => setRecordForm({ ...recordForm, treatment_plan: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700"
            >
              Salvar Evolução no Prontuário
            </button>
          </form>

          <div className="space-y-3">
            <h2 className="font-bold text-slate-900">Histórico Clínico</h2>
            {records.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                Nenhum registro clínico para este paciente.
              </div>
            ) : (
              records.map((rec) => (
                <div key={rec.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800">
                      {formatDateTimeBR(rec.attended_at)} • {rec.modality}
                    </span>
                    <span className="text-xs text-slate-500">{rec.vet_name}</span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg">
                    <span>Peso: {rec.weight_kg ?? "—"} kg</span>
                    <span>Temp: {rec.temperature_c ?? "—"} °C</span>
                    <span>FC: {rec.heart_rate ?? "—"} bpm</span>
                    <span>FR: {rec.respiratory_rate ?? "—"} mpm</span>
                  </div>
                  {rec.diagnosis && (
                    <p className="text-sm font-semibold text-slate-900">Diagnóstico: {rec.diagnosis}</p>
                  )}
                  <p className="text-xs text-slate-700">
                    <strong>Anamnese:</strong> {rec.anamnesis}
                  </p>
                  {rec.physical_exam && (
                    <p className="text-xs text-slate-700">
                      <strong>Exame Físico:</strong> {rec.physical_exam}
                    </p>
                  )}
                  {rec.treatment_plan && (
                    <p className="text-xs text-slate-700">
                      <strong>Conduta:</strong> {rec.treatment_plan}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: VACCINES */}
      {tab === "vaccines" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleCreateVaccine} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="font-bold text-slate-900">Aplicar / Registrar Vacina</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Vincular ao Estoque (baixa automática de 1 dose)
              </label>
              <select
                value={vacForm.inventory_item_id}
                onChange={(e) => handleSelectStockVaccine(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="">Opcional — selecionar vacina do estoque...</option>
                {vaccineStock.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} (Disp: {v.quantity} {v.unit} • Lote: {v.batch})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vacina *</label>
                <input
                  required
                  value={vacForm.vaccine_name}
                  onChange={(e) => setVacForm({ ...vacForm, vaccine_name: e.target.value })}
                  placeholder="Ex: V10, Antirrábica, V4"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Dose</label>
                <select
                  value={vacForm.dose_number}
                  onChange={(e) => setVacForm({ ...vacForm, dose_number: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option>1ª Dose</option>
                  <option>2ª Dose</option>
                  <option>3ª Dose</option>
                  <option>Reforço Anual</option>
                  <option>Dose Única</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fabricante</label>
                <input
                  value={vacForm.manufacturer}
                  onChange={(e) => setVacForm({ ...vacForm, manufacturer: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lote</label>
                <input
                  value={vacForm.batch}
                  onChange={(e) => setVacForm({ ...vacForm, batch: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Data de Aplicação</label>
                <input
                  type="date"
                  value={vacForm.applied_at}
                  onChange={(e) => setVacForm({ ...vacForm, applied_at: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Próximo Reforço</label>
                <input
                  type="date"
                  value={vacForm.next_due_at}
                  onChange={(e) => setVacForm({ ...vacForm, next_due_at: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700"
            >
              Registrar Vacina
            </button>
          </form>

          <div className="space-y-3">
            <h2 className="font-bold text-slate-900">Carteira de Vacinação</h2>
            {vaccines.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                Nenhuma vacina registrada.
              </div>
            ) : (
              vaccines.map((v) => {
                const overdue = v.next_due_at && v.next_due_at < today;
                return (
                  <div key={v.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{v.vaccine_name}</span>
                        <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                          {v.dose_number}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Aplicada em {formatDateBR(v.applied_at)} • Lote: {v.batch || "—"} ({v.manufacturer || "—"})
                      </p>
                      {v.next_due_at && (
                        <p className={`text-xs font-semibold mt-1 ${overdue ? "text-rose-600" : "text-teal-700"}`}>
                          Próximo reforço: {formatDateBR(v.next_due_at)} {overdue ? "(Atrasada)" : ""}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PRESCRIPTIONS */}
      {tab === "prescriptions" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleCreatePrescription} className="no-print bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">Nova Receita Veterinária</h2>
              <button
                type="button"
                onClick={() =>
                  setRxItems([
                    ...rxItems,
                    { medication: "", dosage: "", frequency: "", duration: "", route: "Uso Oral", instructions: "" },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Adicionar Item
              </button>
            </div>

            {rxItems.map((item, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600">Medicamento #{idx + 1}</span>
                  {rxItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setRxItems(rxItems.filter((_, i) => i !== idx))}
                      className="text-rose-600 hover:text-rose-800"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <input
                  required
                  placeholder="Nome do medicamento e concentração"
                  value={item.medication}
                  onChange={(e) => {
                    const copy = [...rxItems];
                    copy[idx].medication = e.target.value;
                    setRxItems(copy);
                  }}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="Dose (ex: 1 comp)"
                    value={item.dosage}
                    onChange={(e) => {
                      const copy = [...rxItems];
                      copy[idx].dosage = e.target.value;
                      setRxItems(copy);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                  <input
                    placeholder="Via (ex: Uso Oral)"
                    value={item.route}
                    onChange={(e) => {
                      const copy = [...rxItems];
                      copy[idx].route = e.target.value;
                      setRxItems(copy);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="Frequência (ex: 12/12h)"
                    value={item.frequency}
                    onChange={(e) => {
                      const copy = [...rxItems];
                      copy[idx].frequency = e.target.value;
                      setRxItems(copy);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                  <input
                    placeholder="Duração (ex: 7 dias)"
                    value={item.duration}
                    onChange={(e) => {
                      const copy = [...rxItems];
                      copy[idx].duration = e.target.value;
                      setRxItems(copy);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                </div>
                <input
                  placeholder="Instruções específicas (ex: dar após refeição)"
                  value={item.instructions}
                  onChange={(e) => {
                    const copy = [...rxItems];
                    copy[idx].instructions = e.target.value;
                    setRxItems(copy);
                  }}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
                />
              </div>
            ))}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Recomendações Gerais</label>
              <textarea
                rows={2}
                value={rxNotes}
                onChange={(e) => setRxNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700"
            >
              Emitir Receita
            </button>

            {prescriptions.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-semibold text-slate-500">Receitas anteriores:</p>
                <div className="flex flex-wrap gap-2">
                  {prescriptions.map((rx) => (
                    <button
                      type="button"
                      key={rx.id}
                      onClick={() => setPrintingRx(rx)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                        printingRx?.id === rx.id
                          ? "bg-teal-50 border-teal-400 text-teal-900"
                          : "bg-white border-slate-200 text-slate-600"
                      }`}
                    >
                      Receita #{rx.id} ({formatDateBR(rx.issued_at)})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </form>

          {/* Printable Prescription View */}
          <div className="space-y-3">
            <div className="no-print flex items-center justify-between">
              <h2 className="font-bold text-slate-900">Visualização para Impressão</h2>
              {printingRx && (
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  <Printer className="h-4 w-4" /> Imprimir Receita
                </button>
              )}
            </div>

            {printingRx ? (
              <div className="print-card bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
                <div className="border-b border-slate-200 pb-4 flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-teal-800">
                      {settings?.clinic_name || "VetCare Consultório & Domiciliar"}
                    </h3>
                    <p className="text-xs text-slate-500">{settings?.address}</p>
                    <p className="text-xs text-slate-500">{settings?.phone}</p>
                  </div>
                  <div className="text-right text-xs text-slate-600">
                    <p className="font-bold text-slate-900">RECEITUÁRIO VETERINÁRIO</p>
                    <p>Emissão: {formatDateBR(printingRx.issued_at)}</p>
                  </div>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl text-xs space-y-1">
                  <p>
                    <strong>Paciente:</strong> {printingRx.pet_name} ({printingRx.pet_species})
                    {printingRx.pet_weight ? ` • Peso: ${printingRx.pet_weight} kg` : ""}
                  </p>
                  <p>
                    <strong>Tutor:</strong> {printingRx.tutor_name}
                    {printingRx.tutor_cpf ? ` • CPF: ${printingRx.tutor_cpf}` : ""}
                  </p>
                </div>

                <div className="space-y-4">
                  {(printingRx.items || []).map((it, i) => (
                    <div key={i} className="border-l-2 border-teal-500 pl-3">
                      <p className="font-bold text-sm text-slate-900">
                        {i + 1}. {it.medication}{" "}
                        <span className="text-xs font-normal text-slate-500">({it.route})</span>
                      </p>
                      <p className="text-xs text-slate-700 mt-0.5">
                        Administrar <strong>{it.dosage}</strong> • {it.frequency} • por {it.duration}.
                      </p>
                      {it.instructions && <p className="text-xs text-slate-600 italic mt-0.5">{it.instructions}</p>}
                    </div>
                  ))}
                </div>

                {printingRx.general_instructions && (
                  <div className="text-xs text-slate-700 bg-amber-50/70 p-3 rounded-xl border border-amber-200/70">
                    <strong>Observações:</strong> {printingRx.general_instructions}
                  </div>
                )}

                <div className="pt-8 text-center">
                  <div className="w-64 mx-auto border-t border-slate-400 pt-1 text-xs">
                    <p className="font-bold text-slate-900">{printingRx.vet_name}</p>
                    <p className="text-slate-600">{printingRx.crmv}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                Emita uma receita ao lado para visualizar e imprimir.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProntuarioPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Carregando prontuário...</div>}>
      <ProntuarioContent />
    </Suspense>
  );
}
