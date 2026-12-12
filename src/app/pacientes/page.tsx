"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, PawPrint, Phone, Plus, Search, Trash2, User } from "lucide-react";
import type { Pet, Tutor } from "@/lib/types";
import { calcAgeLabel } from "@/lib/format";

export default function PacientesPage() {
  const [tab, setTab] = useState<"pets" | "tutors">("pets");
  const [search, setSearch] = useState("");
  const [pets, setPets] = useState<Pet[]>([]);
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [showPetModal, setShowPetModal] = useState(false);
  const [showTutorModal, setShowTutorModal] = useState(false);

  const [tutorForm, setTutorForm] = useState({
    name: "",
    cpf: "",
    phone: "",
    email: "",
    cep: "",
    address: "",
    neighborhood: "",
    city: "São Paulo",
    reference_point: "",
    notes: "",
  });

  const [petForm, setPetForm] = useState({
    tutor_id: "",
    name: "",
    species: "Cão",
    breed: "SRD",
    sex: "Macho",
    birth_date: "",
    weight_kg: "",
    coat_color: "",
    neutered: false,
    microchip: "",
    allergies: "",
    notes: "",
  });

  const loadData = useCallback(async () => {
    const q = encodeURIComponent(search);
    const [pRes, tRes] = await Promise.all([
      fetch(`/api/pets?q=${q}`),
      fetch(`/api/tutors?q=${q}`),
    ]);
    setPets(await pRes.json());
    setTutors(await tRes.json());
  }, [search]);

  useEffect(() => {
    let active = true;
    const q = encodeURIComponent(search);
    Promise.all([
      fetch(`/api/pets?q=${q}`).then((r) => r.json()),
      fetch(`/api/tutors?q=${q}`).then((r) => r.json()),
    ]).then(([pData, tData]) => {
      if (!active) return;
      setPets(pData);
      setTutors(tData);
    });
    return () => {
      active = false;
    };
  }, [search]);

  const handleSaveTutor = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/tutors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(tutorForm),
    });
    if (res.ok) {
      setShowTutorModal(false);
      setTutorForm({
        name: "",
        cpf: "",
        phone: "",
        email: "",
        cep: "",
        address: "",
        neighborhood: "",
        city: "São Paulo",
        reference_point: "",
        notes: "",
      });
      loadData();
    }
  };

  const handleSavePet = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/pets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(petForm),
    });
    if (res.ok) {
      setShowPetModal(false);
      setPetForm({
        tutor_id: "",
        name: "",
        species: "Cão",
        breed: "SRD",
        sex: "Macho",
        birth_date: "",
        weight_kg: "",
        coat_color: "",
        neutered: false,
        microchip: "",
        allergies: "",
        notes: "",
      });
      loadData();
    }
  };

  const deletePet = async (id: number) => {
    if (!confirm("Excluir paciente e todo seu histórico?")) return;
    await fetch(`/api/pets/${id}`, { method: "DELETE" });
    loadData();
  };

  const deleteTutor = async (id: number) => {
    if (!confirm("Excluir tutor e todos os pets vinculados?")) return;
    await fetch(`/api/tutors/${id}`, { method: "DELETE" });
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tutores & Pacientes (Pets)</h1>
          <p className="text-sm text-slate-500">
            Cadastros completos com endereço e ponto de referência para atendimento domiciliar.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowTutorModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            <User className="h-4 w-4 text-teal-600" /> Novo Tutor
          </button>
          <button
            onClick={() => setShowPetModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 shadow-sm"
          >
            <Plus className="h-4 w-4" /> Novo Pet
          </button>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-1.5">
          <button
            onClick={() => setTab("pets")}
            className={`px-3.5 py-2 rounded-xl text-sm font-medium ${
              tab === "pets" ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Pacientes ({pets.length})
          </button>
          <button
            onClick={() => setTab("tutors")}
            className={`px-3.5 py-2 rounded-xl text-sm font-medium ${
              tab === "tutors" ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Tutores ({tutors.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar pet, raça, tutor ou bairro..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      {tab === "pets" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pets.map((pet) => (
            <div
              key={pet.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="h-10 w-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                      <PawPrint className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{pet.name}</h3>
                      <p className="text-xs text-slate-500">
                        {pet.species} • {pet.breed} • {pet.sex}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => deletePet(pet.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 space-y-1 text-xs text-slate-600">
                  <p>
                    <strong>Tutor:</strong> {pet.tutor_name} ({pet.tutor_phone})
                  </p>
                  <p>
                    <strong>Idade:</strong> {calcAgeLabel(pet.birth_date)} •{" "}
                    <strong>Peso:</strong> {pet.weight_kg ? `${pet.weight_kg} kg` : "—"} •{" "}
                    {pet.neutered ? "Castrado" : "Inteiro"}
                  </p>
                  {pet.allergies && pet.allergies !== "Nenhuma conhecida" && (
                    <p className="text-rose-700 font-medium">
                      <strong>Alergias:</strong> {pet.allergies}
                    </p>
                  )}
                  {pet.notes && <p className="text-slate-500 italic">{pet.notes}</p>}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex gap-2">
                <Link
                  href={`/prontuario?petId=${pet.id}`}
                  className="flex-1 text-center py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
                >
                  Prontuário & Vacinas
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tutors.map((t) => (
            <div key={t.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">{t.name}</h3>
                  <p className="text-xs text-slate-500">
                    CPF: {t.cpf || "—"} • {t.pets_count ?? 0} pet(s)
                  </p>
                </div>
                <button
                  onClick={() => deleteTutor(t.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="text-xs text-slate-600 space-y-1">
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-teal-600" />
                  {t.phone} {t.email && `• ${t.email}`}
                </p>
                <p className="flex items-start gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-indigo-600 shrink-0 mt-0.5" />
                  <span>
                    {t.address}
                    {t.neighborhood ? `, ${t.neighborhood}` : ""}
                    {t.city ? ` - ${t.city}` : ""}
                    {t.reference_point ? ` (Ref: ${t.reference_point})` : ""}
                  </span>
                </p>
                {t.notes && <p className="text-slate-500 italic">{t.notes}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Novo Tutor */}
      {showTutorModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Cadastrar Tutor</h2>
            <form onSubmit={handleSaveTutor} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nome Completo *</label>
                <input
                  required
                  value={tutorForm.name}
                  onChange={(e) => setTutorForm({ ...tutorForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Telefone / WhatsApp</label>
                  <input
                    value={tutorForm.phone}
                    onChange={(e) => setTutorForm({ ...tutorForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">CPF</label>
                  <input
                    value={tutorForm.cpf}
                    onChange={(e) => setTutorForm({ ...tutorForm, cpf: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail</label>
                  <input
                    type="email"
                    value={tutorForm.email}
                    onChange={(e) => setTutorForm({ ...tutorForm, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">CEP</label>
                  <input
                    value={tutorForm.cep}
                    onChange={(e) => setTutorForm({ ...tutorForm, cep: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Endereço (para visitas domiciliares)
                </label>
                <input
                  value={tutorForm.address}
                  onChange={(e) => setTutorForm({ ...tutorForm, address: e.target.value })}
                  placeholder="Rua, número e complemento"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bairro</label>
                  <input
                    value={tutorForm.neighborhood}
                    onChange={(e) => setTutorForm({ ...tutorForm, neighborhood: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Cidade</label>
                  <input
                    value={tutorForm.city}
                    onChange={(e) => setTutorForm({ ...tutorForm, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ponto de Referência / Acesso</label>
                <input
                  value={tutorForm.reference_point}
                  onChange={(e) => setTutorForm({ ...tutorForm, reference_point: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTutorModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"
                >
                  Salvar Tutor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Novo Pet */}
      {showPetModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Cadastrar Paciente (Pet)</h2>
            <form onSubmit={handleSavePet} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tutor Responsável *</label>
                <select
                  required
                  value={petForm.tutor_id}
                  onChange={(e) => setPetForm({ ...petForm, tutor_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="">Selecione o tutor...</option>
                  {tutors.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.phone})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nome do Pet *</label>
                  <input
                    required
                    value={petForm.name}
                    onChange={(e) => setPetForm({ ...petForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Espécie</label>
                  <select
                    value={petForm.species}
                    onChange={(e) => setPetForm({ ...petForm, species: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    <option>Cão</option>
                    <option>Gato</option>
                    <option>Ave</option>
                    <option>Roedor</option>
                    <option>Outro</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Raça</label>
                  <input
                    value={petForm.breed}
                    onChange={(e) => setPetForm({ ...petForm, breed: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sexo</label>
                  <select
                    value={petForm.sex}
                    onChange={(e) => setPetForm({ ...petForm, sex: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    <option>Macho</option>
                    <option>Fêmea</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nascimento</label>
                  <input
                    type="date"
                    value={petForm.birth_date}
                    onChange={(e) => setPetForm({ ...petForm, birth_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Peso (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={petForm.weight_kg}
                    onChange={(e) => setPetForm({ ...petForm, weight_kg: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Pelagem</label>
                  <input
                    value={petForm.coat_color}
                    onChange={(e) => setPetForm({ ...petForm, coat_color: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Microchip</label>
                  <input
                    value={petForm.microchip}
                    onChange={(e) => setPetForm({ ...petForm, microchip: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700 pt-4">
                  <input
                    type="checkbox"
                    checked={petForm.neutered}
                    onChange={(e) => setPetForm({ ...petForm, neutered: e.target.checked })}
                    className="rounded"
                  />
                  Animal Castrado
                </label>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Alergias Conhecidas</label>
                <input
                  value={petForm.allergies}
                  onChange={(e) => setPetForm({ ...petForm, allergies: e.target.value })}
                  placeholder="Ex: Dipirona, Sulfa..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Observações Clínicas / Comportamento</label>
                <textarea
                  rows={2}
                  value={petForm.notes}
                  onChange={(e) => setPetForm({ ...petForm, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPetModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"
                >
                  Salvar Paciente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
