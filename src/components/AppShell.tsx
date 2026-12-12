"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  CalendarDays,
  CircleDollarSign,
  FileHeart,
  Home,
  Menu,
  Package,
  PawPrint,
  Settings,
  Stethoscope,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Painel do Dia", icon: Activity },
  { href: "/agenda", label: "Agenda & Domicílio", icon: CalendarDays },
  { href: "/pacientes", label: "Tutores & Pets", icon: PawPrint },
  { href: "/prontuario", label: "Prontuário & Vacinas", icon: FileHeart },
  { href: "/internacao", label: "Internação & Cirurgias", icon: Stethoscope },
  { href: "/estoque", label: "Estoque & Farmácia", icon: Package },
  { href: "/financeiro", label: "Financeiro & PDV", icon: CircleDollarSign },
  { href: "/configuracoes", label: "Configurações", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="no-print lg:hidden sticky top-0 z-30 flex items-center justify-between bg-white border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm">
            <PawPrint className="h-5 w-5" />
          </div>
          <div>
            <div className="font-bold text-slate-900 leading-tight">VetCare</div>
            <div className="text-[11px] text-teal-700 font-medium flex items-center gap-1">
              <Home className="h-3 w-3" /> Consultório & Domiciliar
            </div>
          </div>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Abrir menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-5 border-b border-slate-100 hidden lg:flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm">
            <PawPrint className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-bold text-base text-slate-900 tracking-tight">VetCare</h1>
            <p className="text-xs text-teal-700 font-medium flex items-center gap-1">
              <Home className="h-3 w-3" /> Clínica & Domiciliar
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-teal-50 text-teal-800 border border-teal-200/70"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? "text-teal-600" : "text-slate-400"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 text-xs text-slate-500">
          <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/70">
            <p className="font-semibold text-slate-700">Banco SQLite Local</p>
            <p className="mt-0.5 text-[11px] text-slate-500">Dados salvos localmente em tempo real.</p>
          </div>
        </div>
      </aside>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        {children}
      </main>
    </div>
  );
}
