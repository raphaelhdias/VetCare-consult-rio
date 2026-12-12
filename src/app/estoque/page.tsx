"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowDownCircle, ArrowUpCircle, Package, Plus, Search, Trash2 } from "lucide-react";
import type { InventoryItem, InventoryMovement } from "@/lib/types";
import { formatBRL, formatDateBR } from "@/lib/format";

const CATEGORIES = ["Todas", "Medicamento", "Vacina", "Insumo", "Pet Shop / Ração", "Higiene"];

export default function EstoquePage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todas");
  const [showNewModal, setShowNewModal] = useState(false);
  const [moveModal, setMoveModal] = useState<{ item: InventoryItem; type: "Entrada" | "Saída" } | null>(null);
  const [moveQty, setMoveQty] = useState(1);
  const [moveReason, setMoveReason] = useState("");

  const [form, setForm] = useState({
    name: "",
    sku: "",
    category: "Medicamento",
    unit: "un",
    quantity: 10,
    min_quantity: 5,
    cost_price: 0,
    sale_price: 0,
    batch: "",
    expiry_date: "",
    supplier: "",
    notes: "",
  });

  const loadData = useCallback(async () => {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (category !== "Todas") params.set("category", category);
    const res = await fetch(`/api/inventory?${params.toString()}`);
    const data = await res.json();
    setItems(data.items || []);
    setMovements(data.movements || []);
  }, [search, category]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (category !== "Todas") params.set("category", category);
    fetch(`/api/inventory?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setItems(data.items || []);
        setMovements(data.movements || []);
      });
    return () => {
      active = false;
    };
  }, [search, category]);

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setShowNewModal(false);
      setForm({
        name: "",
        sku: "",
        category: "Medicamento",
        unit: "un",
        quantity: 10,
        min_quantity: 5,
        cost_price: 0,
        sale_price: 0,
        batch: "",
        expiry_date: "",
        supplier: "",
        notes: "",
      });
      loadData();
    }
  };

  const handleMove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moveModal) return;
    await fetch(`/api/inventory/${moveModal.item.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        movement_type: moveModal.type,
        movement_qty: moveQty,
        reason: moveReason || (moveModal.type === "Entrada" ? "Reposição de estoque" : "Uso clínico / baixa"),
      }),
    });
    setMoveModal(null);
    setMoveQty(1);
    setMoveReason("");
    loadData();
  };

  const deleteItem = async (id: number) => {
    if (!confirm("Remover item do estoque?")) return;
    await fetch(`/api/inventory/${id}`, { method: "DELETE" });
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Estoque, Medicamentos & Vacinas</h1>
          <p className="text-sm text-slate-500">
            Controle de lotes, validade, reposição e baixa automática integrada ao PDV e vacinação.
          </p>
        </div>
        <button
          onClick={() => setShowNewModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" /> Novo Item
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                category === cat ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-64">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar nome, SKU ou lote..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Item / Lote</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3">Qtd Atual</th>
                <th className="px-4 py-3">Validade</th>
                <th className="px-4 py-3">Custo / Venda</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => {
                const low = item.quantity <= item.min_quantity;
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        {item.sku ? `SKU: ${item.sku} • ` : ""}Lote: {item.batch || "—"} • {item.supplier || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">{item.category}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          low ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {item.quantity} {item.unit}
                      </span>
                      <span className="block text-[11px] text-slate-400 mt-0.5">Mín: {item.min_quantity}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {item.expiry_date ? formatDateBR(item.expiry_date) : "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      <div>Custo: {formatBRL(item.cost_price)}</div>
                      <div className="font-semibold text-teal-700">Venda: {formatBRL(item.sale_price)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setMoveModal({ item, type: "Entrada" })}
                          className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50"
                          title="Entrada de estoque"
                        >
                          <ArrowUpCircle className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setMoveModal({ item, type: "Saída" })}
                          className="p-1.5 rounded-lg text-amber-700 hover:bg-amber-50"
                          title="Saída de estoque"
                        >
                          <ArrowDownCircle className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => deleteItem(item.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          title="Excluir"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Movements */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <h2 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-sm">
          <Package className="h-4 w-4 text-teal-600" /> Últimas Movimentações
        </h2>
        <div className="space-y-2">
          {movements.slice(0, 10).map((m) => (
            <div key={m.id} className="text-xs flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
              <div>
                <span
                  className={`font-bold mr-2 ${
                    m.type === "Entrada" ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  [{m.type} {m.quantity}]
                </span>
                <span className="font-semibold text-slate-800">{m.item_name}</span>
                <span className="text-slate-500 ml-2">— {m.reason}</span>
              </div>
              <span className="text-slate-400">{m.created_at}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Modal Novo Item */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-slate-900">Cadastrar Item no Estoque</h2>
            <form onSubmit={handleSaveItem} className="space-y-3">
              <input
                required
                placeholder="Nome do medicamento / vacina / produto *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  {CATEGORIES.filter((c) => c !== "Todas").map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <input
                  placeholder="Unidade (un, dose, cx, frasco)"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Qtd Inicial</label>
                  <input
                    type="number"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Estoque Mínimo</label>
                  <input
                    type="number"
                    value={form.min_quantity}
                    onChange={(e) => setForm({ ...form, min_quantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Preço de Custo (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.cost_price}
                    onChange={(e) => setForm({ ...form, cost_price: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Preço de Venda (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.sale_price}
                    onChange={(e) => setForm({ ...form, sale_price: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Lote"
                  value={form.batch}
                  onChange={(e) => setForm({ ...form, batch: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="date"
                  value={form.expiry_date}
                  onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <input
                placeholder="Fornecedor"
                value={form.supplier}
                onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-medium">
                  Cadastrar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Movimentação */}
      {moveModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              {moveModal.type} de Estoque: {moveModal.item.name}
            </h2>
            <form onSubmit={handleMove} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Quantidade ({moveModal.item.unit})</label>
                <input
                  type="number"
                  min={1}
                  value={moveQty}
                  onChange={(e) => setMoveQty(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Motivo</label>
                <input
                  value={moveReason}
                  onChange={(e) => setMoveReason(e.target.value)}
                  placeholder="Ex: Compra NF 123, uso interno..."
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMoveModal(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-medium">
                  Confirmar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
