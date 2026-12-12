"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckSquare, ClipboardList, Plus, Scissors, Stethoscope } from "lucide-react";
import type { Hospitalization, HospitalizationLog, Pet, Surgery } from "@/lib/types";
import { formatBRL, formatDateTimeBR, nowInputDateTime } from "@/lib/format";

export default function InternacaoPage() {
  const [tab, setTab] = useState<"hosp" | "surgery">("hosp");
  const [pets, setPets] = useState<Pet[]>([]);
  const [hospitalizations, setHospitalizations] = useState<Hospitalization[]>([]);
  const [logs, setLogs] = useState<HospitalizationLog[]>([]);
  const [surgeries, setSurgeries] = useState<Surgery[]>([]);

  const [showHospModal, setShowHospModal] = useState(false);
  const [showLogModal, setShowLogModal] = useState<number | null>(null);
  const [showSurgeryModal, setShowSurgeryModal] = useState(false);

  const [hospForm, setHospForm] = useState({
    pet_id: "",
    bed_name: "Baia 01 - Cães",
    admission_at: nowInputDateTime(),
    expected_discharge_at: "",
    status: "Em Observação",
    reason: "",
    protocol: "",
    feeding_notes: "",
    daily_rate: 160,
  });

  const [logForm, setLogForm] = useState({
    logged_at: nowInputDateTime(),
    temperature_c: "",
    medication_given: "",
    notes: "",
  });

  const [surgForm, setSurgForm] = useState({
    pet_id: "",
    procedure_name: "",
    scheduled_at: nowInputDateTime(),
    anesthesia_type: "Inalatória",
    risk_level: "Baixo",
    estimated_price: 450,
    pre_op_fasting_ok: false,
    consent_signed: false,
    post_op_notes: "",
  });

  const loadData = useCallback(async () => {
    const [pRes, hRes, sRes] = await Promise.all([
      fetch("/api/pets"),
      fetch("/api/hospitalizations"),
      fetch("/api/surgeries"),
    ]);
    setPets(await pRes.json());
    const hData = await hRes.json();
    setHospitalizations(hData.hospitalizations || []);
    setLogs(hData.logs || []);
    setSurgeries(await sRes.json());
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/pets").then((r) => r.json()),
      fetch("/api/hospitalizations").then((r) => r.json()),
      fetch("/api/surgeries").then((r) => r.json()),
    ]).then(([pData, hData, sData]) => {
      if (!active) return;
      setPets(pData);
      setHospitalizations(hData.hospitalizations || []);
      setLogs(hData.logs || []);
      setSurgeries(sData);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveHosp = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/hospitalizations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(hospForm),
    });
    if (res.ok) {
      setShowHospModal(false);
      loadData();
    }
  };

  const handleSaveLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showLogModal) return;
    const res = await fetch(`/api/hospitalizations/${showLogModal}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(logForm),
    });
    if (res.ok) {
      setShowLogModal(null);
      setLogForm({ logged_at: nowInputDateTime(), temperature_c: "", medication_given: "", notes: "" });
      loadData();
    }
  };

  const updateHospStatus = async (id: number, status: string) => {
    await fetch(`/api/hospitalizations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  const handleSaveSurgery = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/surgeries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(surgForm),
    });
    if (res.ok) {
      setShowSurgeryModal(false);
      loadData();
    }
  };

  const updateSurgery = async (id: number, patch: Record<string, unknown>) => {
    await fetch(`/api/surgeries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Internação, Observação & Cirurgias</h1>
          <p className="text-sm text-slate-500">
            Controle de leitos/baias, evoluções clínicas e checklist pré/pós-operatório.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setShowHospModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" /> Nova Internação
          </button>
          <button
            onClick={() => setShowSurgeryModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
          >
            <Scissors className="h-4 w-4" /> Agendar Cirurgia
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          onClick={() => setTab("hosp")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold ${
            tab === "hosp" ? "bg-teal-600 text-white" : "bg-white text-slate-600 border border-slate-200"
          }`}
        >
          <Stethoscope className="h-4 w-4" /> Internação / Observação ({hospitalizations.length})
        </button>
        <button
          onClick={() => setTab("surgery")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold ${
            tab === "surgery" ? "bg-indigo-600 text-white" : "bg-white text-slate-600 border border-slate-200"
          }`}
        >
          <Scissors className="h-4 w-4" /> Cirurgias ({surgeries.length})
        </button>
      </div>

      {tab === "hosp" ? (
        <div className="space-y-4">
          {hospitalizations.map((h) => {
            const hLogs = logs.filter((l) => l.hospitalization_id === h.id);
            const active = h.status === "Internado" || h.status === "Em Observação";
            return (
              <div
                key={h.id}
                className={`bg-white rounded-2xl border p-5 space-y-4 ${
                  active ? "border-teal-300 shadow-xs" : "border-slate-200 opacity-80"
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg font-bold text-slate-900">{h.pet_name}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">
                        {h.bed_name}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {h.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Tutor: {h.tutor_name} ({h.tutor_phone}) • Admissão: {formatDateTimeBR(h.admission_at)} • Diária:{" "}
                      {formatBRL(h.daily_rate)}
                    </p>
                  </div>

                  {active && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowLogModal(h.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
                      >
                        <ClipboardList className="h-3.5 w-3.5" /> Nova Evolução
                      </button>
                      <button
                        onClick={() => updateHospStatus(h.id, "Alta")}
                        className="px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
                      >
                        Dar Alta
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs bg-slate-50 p-3 rounded-xl">
                  <div>
                    <strong className="text-slate-700">Motivo:</strong>
                    <p className="text-slate-600 mt-0.5">{h.reason}</p>
                  </div>
                  <div>
                    <strong className="text-slate-700">Protocolo / Medicação:</strong>
                    <p className="text-slate-600 mt-0.5">{h.protocol || "—"}</p>
                  </div>
                  <div>
                    <strong className="text-slate-700">Dieta / Jejum:</strong>
                    <p className="text-slate-600 mt-0.5">{h.feeding_notes || "—"}</p>
                  </div>
                </div>

                {hLogs.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-600">Evoluções & Medicações:</p>
                    {hLogs.map((l) => (
                      <div key={l.id} className="text-xs border-l-2 border-teal-500 pl-3 py-1">
                        <span className="font-semibold text-slate-800">{formatDateTimeBR(l.logged_at)}</span>
                        {l.temperature_c && <span className="ml-2 text-slate-500">Temp: {l.temperature_c}°C</span>}
                        {l.medication_given && (
                          <span className="ml-2 text-indigo-700 font-medium">Medicação: {l.medication_given}</span>
                        )}
                        <p className="text-slate-600 mt-0.5">{l.notes}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {surgeries.map((s) => (
            <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900">{s.pet_name}</span>
                  <span className="text-sm font-semibold text-indigo-700">{s.procedure_name}</span>
                  <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                    Risco {s.risk_level}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {formatDateTimeBR(s.scheduled_at)} • Anestesia: {s.anesthesia_type} • Tutor: {s.tutor_name} •{" "}
                  Valor est.: {formatBRL(s.estimated_price)}
                </p>
                {s.post_op_notes && <p className="text-xs text-slate-600">{s.post_op_notes}</p>}

                <div className="flex flex-wrap gap-4 pt-1 text-xs">
                  <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!s.pre_op_fasting_ok}
                      onChange={(e) => updateSurgery(s.id, { pre_op_fasting_ok: e.target.checked })}
                    />
                    <CheckSquare className="h-3.5 w-3.5 text-teal-600" /> Jejum Pré-Op OK
                  </label>
                  <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!s.consent_signed}
                      onChange={(e) => updateSurgery(s.id, { consent_signed: e.target.checked })}
                    />
                    <CheckSquare className="h-3.5 w-3.5 text-teal-600" /> Termo de Consentimento Assinado
                  </label>
                </div>
              </div>

              <select
                value={s.status}
                onChange={(e) => updateSurgery(s.id, { status: e.target.value })}
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white shrink-0"
              >
                <option>Agendada</option>
                <option>Em Preparo</option>
                <option>Em Andamento</option>
                <option>Concluída</option>
                <option>Cancelada</option>
              </select>
            </div>
          ))}
        </div>
      )}

      {/* Modal Nova Internação */}
      {showHospModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Admitir Paciente em Internação / Observação</h2>
            <form onSubmit={handleSaveHosp} className="space-y-3">
              <select
                required
                value={hospForm.pet_id}
                onChange={(e) => setHospForm({ ...hospForm, pet_id: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="">Selecione o paciente...</option>
                {pets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.species}) — {p.tutor_name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Baia / Leito (ex: Baia 01)"
                  value={hospForm.bed_name}
                  onChange={(e) => setHospForm({ ...hospForm, bed_name: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <select
                  value={hospForm.status}
                  onChange={(e) => setHospForm({ ...hospForm, status: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option>Em Observação</option>
                  <option>Internado</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="datetime-local"
                  value={hospForm.admission_at}
                  onChange={(e) => setHospForm({ ...hospForm, admission_at: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="number"
                  placeholder="Diária (R$)"
                  value={hospForm.daily_rate}
                  onChange={(e) => setHospForm({ ...hospForm, daily_rate: Number(e.target.value) })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <textarea
                rows={2}
                required
                placeholder="Motivo da internação / observação"
                value={hospForm.reason}
                onChange={(e) => setHospForm({ ...hospForm, reason: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Protocolo terapêutico / fluidoterapia"
                value={hospForm.protocol}
                onChange={(e) => setHospForm({ ...hospForm, protocol: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                placeholder="Orientações de alimentação / jejum"
                value={hospForm.feeding_notes}
                onChange={(e) => setHospForm({ ...hospForm, feeding_notes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowHospModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-medium">
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Evolução */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Registrar Evolução Clínica</h2>
            <form onSubmit={handleSaveLog} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="datetime-local"
                  value={logForm.logged_at}
                  onChange={(e) => setLogForm({ ...logForm, logged_at: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="number"
                  step="0.1"
                  placeholder="Temp (°C)"
                  value={logForm.temperature_c}
                  onChange={(e) => setLogForm({ ...logForm, temperature_c: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <input
                placeholder="Medicação administrada neste horário"
                value={logForm.medication_given}
                onChange={(e) => setLogForm({ ...logForm, medication_given: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <textarea
                rows={3}
                required
                placeholder="Evolução do quadro clínico..."
                value={logForm.notes}
                onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowLogModal(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-medium">
                  Registrar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Cirurgia */}
      {showSurgeryModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Agendar Procedimento Cirúrgico</h2>
            <form onSubmit={handleSaveSurgery} className="space-y-3">
              <select
                required
                value={surgForm.pet_id}
                onChange={(e) => setSurgForm({ ...surgForm, pet_id: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="">Selecione o paciente...</option>
                {pets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.species}) — {p.tutor_name}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Procedimento (ex: OSH Eletiva, Tartarectomia)"
                value={surgForm.procedure_name}
                onChange={(e) => setSurgForm({ ...surgForm, procedure_name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="datetime-local"
                  value={surgForm.scheduled_at}
                  onChange={(e) => setSurgForm({ ...surgForm, scheduled_at: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  placeholder="Anestesia"
                  value={surgForm.anesthesia_type}
                  onChange={(e) => setSurgForm({ ...surgForm, anesthesia_type: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={surgForm.risk_level}
                  onChange={(e) => setSurgForm({ ...surgForm, risk_level: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option>Baixo</option>
                  <option>Moderado</option>
                  <option>Alto</option>
                </select>
                <input
                  type="number"
                  placeholder="Valor estimado (R$)"
                  value={surgForm.estimated_price}
                  onChange={(e) => setSurgForm({ ...surgForm, estimated_price: Number(e.target.value) })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Observações pré / pós-operatórias"
                value={surgForm.post_op_notes}
                onChange={(e) => setSurgForm({ ...surgForm, post_op_notes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSurgeryModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">
                  Agendar Cirurgia
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
