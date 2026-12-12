"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Car, Home, MapPin, Plus, Trash2 } from "lucide-react";
import type { Appointment, Pet } from "@/lib/types";
import { formatBRL, formatDateTimeBR, todayInputDate } from "@/lib/format";

const SERVICE_TYPES = [
  "Consulta Clínica",
  "Atendimento Domiciliar",
  "Vacinação",
  "Banho e Tosa",
  "Retorno",
  "Cirurgia",
];

const STATUS_OPTIONS = ["Agendado", "Confirmado", "Em Atendimento", "Concluído", "Cancelado"];

export default function AgendaPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [pets, setPets] = useState<Pet[]>([]);
  const [filterDate, setFilterDate] = useState("");
  const [filterModality, setFilterModality] = useState("Todos");
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    pet_id: "",
    service_type: "Consulta Clínica",
    modality: "Consultório" as "Consultório" | "Domiciliar",
    scheduled_at: `${todayInputDate()}T09:00`,
    duration_min: 30,
    home_address: "",
    travel_fee: 0,
    price: 160,
    reason: "",
  });

  const loadData = useCallback(async () => {
    const params = new URLSearchParams();
    if (filterDate) params.set("date", filterDate);
    if (filterModality !== "Todos") params.set("modality", filterModality);

    const [aRes, pRes] = await Promise.all([
      fetch(`/api/appointments?${params.toString()}`),
      fetch("/api/pets"),
    ]);
    setAppointments(await aRes.json());
    setPets(await pRes.json());
  }, [filterDate, filterModality]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (filterDate) params.set("date", filterDate);
    if (filterModality !== "Todos") params.set("modality", filterModality);
    Promise.all([
      fetch(`/api/appointments?${params.toString()}`).then((r) => r.json()),
      fetch("/api/pets").then((r) => r.json()),
    ]).then(([aData, pData]) => {
      if (!active) return;
      setAppointments(aData);
      setPets(pData);
    });
    return () => {
      active = false;
    };
  }, [filterDate, filterModality]);

  const handlePetChange = (petId: string) => {
    const pet = pets.find((p) => String(p.id) === petId);
    const addr = pet ? [pet.tutor_address, pet.tutor_neighborhood].filter(Boolean).join(" - ") : "";
    setForm((prev) => ({
      ...prev,
      pet_id: petId,
      home_address: prev.modality === "Domiciliar" ? addr : prev.home_address,
    }));
  };

  const handleModalityChange = (mod: "Consultório" | "Domiciliar") => {
    const pet = pets.find((p) => String(p.id) === form.pet_id);
    const addr = pet ? [pet.tutor_address, pet.tutor_neighborhood].filter(Boolean).join(" - ") : "";
    setForm((prev) => ({
      ...prev,
      modality: mod,
      service_type: mod === "Domiciliar" ? "Atendimento Domiciliar" : prev.service_type,
      home_address: mod === "Domiciliar" ? prev.home_address || addr : "",
      travel_fee: mod === "Domiciliar" ? (prev.travel_fee || 60) : 0,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setShowModal(false);
      setForm({
        pet_id: "",
        service_type: "Consulta Clínica",
        modality: "Consultório",
        scheduled_at: `${todayInputDate()}T09:00`,
        duration_min: 30,
        home_address: "",
        travel_fee: 0,
        price: 160,
        reason: "",
      });
      loadData();
    }
  };

  const updateStatus = async (id: number, status: string) => {
    await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  const deleteAppointment = async (id: number) => {
    if (!confirm("Remover este agendamento?")) return;
    await fetch(`/api/appointments/${id}`, { method: "DELETE" });
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Agenda & Atendimento Domiciliar</h1>
          <p className="text-sm text-slate-500">
            Consultas no consultório, visitas em domicílio, vacinação e banho & tosa.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 shadow-sm"
        >
          <Plus className="h-4 w-4" /> Novo Agendamento
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-600">Data:</label>
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
          />
          {filterDate && (
            <button
              onClick={() => setFilterDate("")}
              className="text-xs text-teal-700 hover:underline"
            >
              Todas as datas
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 ml-auto">
          {["Todos", "Consultório", "Domiciliar"].map((mod) => (
            <button
              key={mod}
              onClick={() => setFilterModality(mod)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterModality === mod
                  ? "bg-teal-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {mod}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="space-y-3">
        {appointments.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
            Nenhum agendamento encontrado para os filtros selecionados.
          </div>
        ) : (
          appointments.map((appt) => {
            const isHome = appt.modality === "Domiciliar";
            const total = Number(appt.price || 0) + Number(appt.travel_fee || 0);
            return (
              <div
                key={appt.id}
                className={`bg-white rounded-2xl border p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  isHome ? "border-indigo-200" : "border-slate-200"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800">
                      <CalendarDays className="h-3.5 w-3.5 text-teal-600" />
                      {formatDateTimeBR(appt.scheduled_at)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                        isHome ? "bg-indigo-100 text-indigo-800" : "bg-teal-100 text-teal-800"
                      }`}
                    >
                      {isHome ? <Car className="h-3.5 w-3.5" /> : <Home className="h-3.5 w-3.5" />}
                      {appt.modality} • {appt.service_type}
                    </span>
                    <span className="text-xs font-semibold text-slate-700">
                      {formatBRL(total)}
                      {isHome && appt.travel_fee > 0 && (
                        <span className="text-slate-400 font-normal"> (incl. desloc. {formatBRL(appt.travel_fee)})</span>
                      )}
                    </span>
                  </div>

                  <div className="text-base font-semibold text-slate-900">
                    {appt.pet_name}{" "}
                    <span className="text-sm font-normal text-slate-500">
                      ({appt.pet_species}) • Tutor: {appt.tutor_name} • {appt.tutor_phone}
                    </span>
                  </div>

                  {isHome && appt.home_address && (
                    <div className="flex items-center gap-1.5 text-xs text-indigo-700 font-medium">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>{appt.home_address}</span>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(appt.home_address)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="underline ml-1 text-indigo-900"
                      >
                        Abrir Mapa
                      </a>
                    </div>
                  )}

                  {appt.reason && <p className="text-xs text-slate-600">{appt.reason}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={appt.status}
                    onChange={(e) => updateStatus(appt.id, e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium bg-white"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <Link
                    href={`/prontuario?petId=${appt.pet_id}&appointmentId=${appt.id}`}
                    className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-medium hover:bg-teal-700"
                  >
                    Prontuário
                  </Link>

                  <button
                    onClick={() => deleteAppointment(appt.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Excluir"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal Novo Agendamento */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Novo Agendamento</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Paciente (Pet) *</label>
                <select
                  required
                  value={form.pet_id}
                  onChange={(e) => handlePetChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="">Selecione um paciente...</option>
                  {pets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.species}) — Tutor: {p.tutor_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Modalidade</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(["Consultório", "Domiciliar"] as const).map((mod) => (
                      <button
                        type="button"
                        key={mod}
                        onClick={() => handleModalityChange(mod)}
                        className={`py-2 px-2 rounded-xl text-xs font-semibold border ${
                          form.modality === mod
                            ? "bg-teal-600 text-white border-teal-600"
                            : "bg-white text-slate-600 border-slate-300"
                        }`}
                      >
                        {mod}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Serviço</label>
                  <select
                    value={form.service_type}
                    onChange={(e) => setForm({ ...form, service_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    {SERVICE_TYPES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Data e Hora *</label>
                  <input
                    type="datetime-local"
                    required
                    value={form.scheduled_at}
                    onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Valor do Serviço (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              {form.modality === "Domiciliar" && (
                <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-indigo-900 mb-1">
                      Endereço do Atendimento Domiciliar
                    </label>
                    <input
                      type="text"
                      value={form.home_address}
                      onChange={(e) => setForm({ ...form, home_address: e.target.value })}
                      placeholder="Rua, número, complemento e bairro"
                      className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-900 mb-1">
                      Taxa de Deslocamento (R$)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={form.travel_fee}
                      onChange={(e) => setForm({ ...form, travel_fee: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white text-sm"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Motivo / Observações</label>
                <textarea
                  rows={2}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  placeholder="Queixa principal, orientações para banho/tosa, etc."
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"
                >
                  Salvar Agendamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
