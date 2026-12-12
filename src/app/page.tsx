"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarDays,
  Car,
  CircleDollarSign,
  Home,
  Package,
  PawPrint,
  Plus,
  Stethoscope,
  Syringe,
} from "lucide-react";
import type {
  Appointment,
  ClinicSettings,
  Hospitalization,
  InventoryItem,
  Surgery,
  Vaccination,
} from "@/lib/types";
import { formatBRL, formatDateBR, formatDateTimeBR } from "@/lib/format";

interface DashboardData {
  today: string;
  settings: ClinicSettings;
  counts: { tutors: number; pets: number };
  todayAppointments: Appointment[];
  lowStockItems: InventoryItem[];
  vaccineAlerts: Vaccination[];
  activeHospitalizations: Hospitalization[];
  upcomingSurgeries: Surgery[];
  financial: {
    todayIncome: number;
    todayExpense: number;
    monthIncome: number;
    monthExpense: number;
  };
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-64 bg-slate-200 rounded-lg" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  const homeVisitsToday = data.todayAppointments.filter((a) => a.modality === "Domiciliar").length;
  const clinicToday = data.todayAppointments.length - homeVisitsToday;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {data.settings?.clinic_name || "VetCare"}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {data.settings?.vet_name} • {data.settings?.crmv} • Hoje, {formatDateBR(data.today)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/agenda"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 shadow-sm"
          >
            <Plus className="h-4 w-4" /> Novo Agendamento
          </Link>
          <Link
            href="/prontuario"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            <Stethoscope className="h-4 w-4 text-teal-600" /> Abrir Prontuário
          </Link>
          <Link
            href="/financeiro"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            <CircleDollarSign className="h-4 w-4 text-emerald-600" /> PDV Rápido
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Agenda Hoje</span>
            <CalendarDays className="h-5 w-5 text-teal-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{data.todayAppointments.length}</div>
          <p className="text-xs text-slate-500 mt-1">
            {clinicToday} no consultório • {homeVisitsToday} domiciliar(es)
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Caixa do Dia</span>
            <CircleDollarSign className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-700">
            {formatBRL(data.financial.todayIncome - data.financial.todayExpense)}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Entradas: {formatBRL(data.financial.todayIncome)} • Mês: {formatBRL(data.financial.monthIncome)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Internação / Obs.</span>
            <Stethoscope className="h-5 w-5 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{data.activeHospitalizations.length}</div>
          <p className="text-xs text-slate-500 mt-1">
            {data.upcomingSurgeries.length} cirurgia(s) programada(s)
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Alertas Clínicos</span>
            <AlertTriangle className="h-5 w-5 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {data.vaccineAlerts.length + data.lowStockItems.length}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {data.vaccineAlerts.length} vacina(s) • {data.lowStockItems.length} estoque/validade
          </p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Appointments */}
        <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-teal-600" />
              Atendimentos de Hoje
            </h2>
            <Link href="/agenda" className="text-xs font-medium text-teal-700 hover:underline">
              Ver agenda completa →
            </Link>
          </div>

          {data.todayAppointments.length === 0 ? (
            <div className="text-center py-8 text-sm text-slate-500">
              Nenhum atendimento agendado para hoje.
            </div>
          ) : (
            <div className="space-y-3">
              {data.todayAppointments.map((appt) => {
                const isHome = appt.modality === "Domiciliar";
                return (
                  <div
                    key={appt.id}
                    className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isHome ? "border-indigo-200 bg-indigo-50/40" : "border-slate-200 bg-slate-50/40"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-800">
                          {appt.scheduled_at.slice(11, 16)}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {appt.pet_name}
                        </span>
                        <span className="text-xs text-slate-500">({appt.tutor_name})</span>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${
                            isHome ? "bg-indigo-100 text-indigo-800" : "bg-teal-100 text-teal-800"
                          }`}
                        >
                          {isHome ? <Car className="h-3 w-3" /> : <Home className="h-3 w-3" />}
                          {appt.service_type}
                        </span>
                      </div>
                      {isHome && appt.home_address && (
                        <p className="text-xs text-indigo-700 font-medium">
                          Endereço: {appt.home_address}
                        </p>
                      )}
                      {appt.reason && <p className="text-xs text-slate-600">{appt.reason}</p>}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700">
                        {appt.status}
                      </span>
                      <Link
                        href={`/prontuario?petId=${appt.pet_id}&appointmentId=${appt.id}`}
                        className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-medium hover:bg-teal-700"
                      >
                        Atender
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right column: Active Hospitalizations & Surgeries */}
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                <Stethoscope className="h-4 w-4 text-indigo-600" />
                Internação / Observação
              </h2>
              <Link href="/internacao" className="text-xs font-medium text-teal-700 hover:underline">
                Gerenciar →
              </Link>
            </div>

            {data.activeHospitalizations.length === 0 ? (
              <p className="text-sm text-slate-500 py-3">Nenhum paciente internado no momento.</p>
            ) : (
              <div className="space-y-2.5">
                {data.activeHospitalizations.map((h) => (
                  <div key={h.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-slate-900">{h.pet_name}</span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                        {h.bed_name}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{h.reason}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Admissão: {formatDateTimeBR(h.admission_at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                <Syringe className="h-4 w-4 text-amber-600" />
                Vacinas Vencendo / Atrasadas
              </h2>
              <Link href="/prontuario" className="text-xs font-medium text-teal-700 hover:underline">
                Ver carteira →
              </Link>
            </div>
            {data.vaccineAlerts.length === 0 ? (
              <p className="text-sm text-slate-500 py-2">Nenhuma vacina vencendo nos próximos 15 dias.</p>
            ) : (
              <div className="space-y-2">
                {data.vaccineAlerts.map((v) => {
                  const overdue = v.next_due_at < data.today;
                  return (
                    <div
                      key={v.id}
                      className={`p-2.5 rounded-xl border text-xs ${
                        overdue ? "bg-rose-50 border-rose-200" : "bg-amber-50 border-amber-200"
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span className="text-slate-900">
                          {v.pet_name} • {v.vaccine_name}
                        </span>
                        <span className={overdue ? "text-rose-700" : "text-amber-700"}>
                          {overdue ? "Atrasada" : "Vence em breve"}
                        </span>
                      </div>
                      <p className="text-slate-600 mt-0.5">
                        Tutor: {v.tutor_name} ({v.tutor_phone}) • Previsto: {formatDateBR(v.next_due_at)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Bottom Row: Stock Alerts & Upcoming Surgeries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <Package className="h-4 w-4 text-rose-600" />
              Alertas de Estoque & Validade
            </h2>
            <Link href="/estoque" className="text-xs font-medium text-teal-700 hover:underline">
              Ir para estoque →
            </Link>
          </div>
          {data.lowStockItems.length === 0 ? (
            <p className="text-sm text-slate-500">Todos os itens estão com estoque e validade regulares.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.lowStockItems.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      {item.category} • Validade: {item.expiry_date ? formatDateBR(item.expiry_date) : "N/A"}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block px-2 py-0.5 rounded-md text-xs font-semibold bg-rose-100 text-rose-800">
                      {item.quantity} {item.unit} (mín. {item.min_quantity})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <PawPrint className="h-4 w-4 text-teal-600" />
              Cirurgias Programadas & Resumo Cadastral
            </h2>
            <Link href="/internacao" className="text-xs font-medium text-teal-700 hover:underline">
              Centro cirúrgico →
            </Link>
          </div>
          <div className="mb-3 flex gap-3 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
              {data.counts.tutors} Tutores cadastrados
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
              {data.counts.pets} Pets ativos
            </span>
          </div>
          {data.upcomingSurgeries.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhuma cirurgia agendada.</p>
          ) : (
            <div className="space-y-2">
              {data.upcomingSurgeries.map((s) => (
                <div key={s.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {s.pet_name} — {s.procedure_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDateTimeBR(s.scheduled_at)} • Tutor: {s.tutor_name}
                    </p>
                  </div>
                  <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700">
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
