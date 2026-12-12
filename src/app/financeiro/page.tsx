"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CircleDollarSign, MinusCircle, Plus, ShoppingCart, Trash2 } from "lucide-react";
import type { FinancialItem, FinancialTransaction, InventoryItem, Pet } from "@/lib/types";
import { formatBRL, formatDateTimeBR, nowInputDateTime } from "@/lib/format";

const QUICK_SERVICES = [
  { name: "Consulta Clínica (Consultório)", price: 160, category: "Consulta" },
  { name: "Atendimento Domiciliar (Consulta)", price: 180, category: "Atendimento Domiciliar" },
  { name: "Taxa de Deslocamento Domiciliar", price: 60, category: "Atendimento Domiciliar" },
  { name: "Banho e Tosa", price: 95, category: "Banho e Tosa" },
  { name: "Aplicação de Vacina", price: 110, category: "Vacinação" },
];

export default function FinanceiroPage() {
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  const [summary, setSummary] = useState({
    todayIncome: 0,
    todayExpense: 0,
    monthIncome: 0,
    monthExpense: 0,
    pendingReceivables: 0,
  });
  const [pets, setPets] = useState<Pet[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);

  // PDV Cart
  const [cart, setCart] = useState<FinancialItem[]>([]);
  const [selectedPetId, setSelectedPetId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("PIX");
  const [category, setCategory] = useState("Venda PDV");

  // Expense Modal
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    category: "Fornecedor / Estoque",
    description: "",
    amount: 0,
    payment_method: "PIX",
  });

  const loadData = useCallback(async () => {
    const [fRes, pRes, iRes] = await Promise.all([
      fetch("/api/financial"),
      fetch("/api/pets"),
      fetch("/api/inventory"),
    ]);
    const fData = await fRes.json();
    setTransactions(fData.transactions || []);
    setSummary(fData.summary || {});
    setPets(await pRes.json());
    const iData = await iRes.json();
    setInventory((iData.items || []).filter((it: InventoryItem) => it.sale_price > 0 && it.quantity > 0));
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/financial").then((r) => r.json()),
      fetch("/api/pets").then((r) => r.json()),
      fetch("/api/inventory").then((r) => r.json()),
    ]).then(([fData, pData, iData]) => {
      if (!active) return;
      setTransactions(fData.transactions || []);
      setSummary(fData.summary || {});
      setPets(pData);
      setInventory((iData.items || []).filter((it: InventoryItem) => it.sale_price > 0 && it.quantity > 0));
    });
    return () => {
      active = false;
    };
  }, []);

  const addServiceToCart = (svc: { name: string; price: number; category: string }) => {
    setCategory(svc.category);
    setCart((prev) => [...prev, { name: svc.name, qty: 1, unit_price: svc.price }]);
  };

  const addInventoryToCart = (item: InventoryItem) => {
    setCart((prev) => [
      ...prev,
      { inventory_item_id: item.id, name: item.name, qty: 1, unit_price: item.sale_price },
    ]);
  };

  const cartTotal = cart.reduce((acc, i) => acc + i.qty * i.unit_price, 0);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    const pet = pets.find((p) => String(p.id) === selectedPetId);
    const res = await fetch("/api/financial", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "Entrada",
        category,
        description: `${cart.map((c) => `${c.qty}x ${c.name}`).join(", ")}${pet ? ` - ${pet.name}` : ""}`,
        amount: cartTotal,
        payment_method: paymentMethod,
        tutor_id: pet ? pet.tutor_id : null,
        pet_id: pet ? pet.id : null,
        items: cart,
        occurred_at: nowInputDateTime(),
        status: "Pago",
      }),
    });
    if (res.ok) {
      setCart([]);
      setSelectedPetId("");
      loadData();
    }
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/financial", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "Saída",
        ...expenseForm,
        occurred_at: nowInputDateTime(),
        status: "Pago",
      }),
    });
    if (res.ok) {
      setShowExpenseModal(false);
      setExpenseForm({ category: "Fornecedor / Estoque", description: "", amount: 0, payment_method: "PIX" });
      loadData();
    }
  };

  const deleteTx = async (id: number) => {
    if (!confirm("Remover lançamento financeiro?")) return;
    await fetch(`/api/financial/${id}`, { method: "DELETE" });
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Financeiro, Caixa & PDV</h1>
          <p className="text-sm text-slate-500">
            Frente de caixa ágil para serviços clínicos, visitas domiciliares e produtos com baixa automática.
          </p>
        </div>
        <button
          onClick={() => setShowExpenseModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-medium hover:bg-rose-700"
        >
          <MinusCircle className="h-4 w-4" /> Lançar Despesa
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <span className="text-xs font-semibold text-slate-500 uppercase">Saldo Hoje</span>
          <p className="text-2xl font-bold text-emerald-700 mt-1">
            {formatBRL(summary.todayIncome - summary.todayExpense)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Entradas hoje: {formatBRL(summary.todayIncome)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <span className="text-xs font-semibold text-slate-500 uppercase">Receita no Mês</span>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatBRL(summary.monthIncome)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <span className="text-xs font-semibold text-slate-500 uppercase">Despesas no Mês</span>
          <p className="text-2xl font-bold text-rose-600 mt-1">{formatBRL(summary.monthExpense)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <span className="text-xs font-semibold text-slate-500 uppercase">Resultado Líquido Mês</span>
          <p className="text-2xl font-bold text-teal-700 mt-1">
            {formatBRL(summary.monthIncome - summary.monthExpense)}
          </p>
        </div>
      </div>

      {/* PDV + History */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* PDV */}
        <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <ShoppingCart className="h-4 w-4 text-teal-600" /> PDV Rápido (Atendimento / Venda)
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Paciente / Tutor (opcional)</label>
            <select
              value={selectedPetId}
              onChange={(e) => setSelectedPetId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            >
              <option value="">Venda avulsa / Balcão</option>
              {pets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.tutor_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-1.5">Serviços Rápidos:</p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SERVICES.map((svc) => (
                <button
                  type="button"
                  key={svc.name}
                  onClick={() => addServiceToCart(svc)}
                  className="px-2.5 py-1.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 text-xs font-medium hover:bg-teal-100"
                >
                  + {svc.name} ({formatBRL(svc.price)})
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-1.5">Produtos / Medicamentos do Estoque:</p>
            <select
              onChange={(e) => {
                const it = inventory.find((x) => String(x.id) === e.target.value);
                if (it) addInventoryToCart(it);
                e.target.value = "";
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            >
              <option value="">Adicionar produto do estoque...</option>
              {inventory.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name} — {formatBRL(it.sale_price)} (Disp: {it.quantity} {it.unit})
                </option>
              ))}
            </select>
          </div>

          {/* Cart Items */}
          <div className="border-t border-slate-100 pt-3 space-y-2">
            {cart.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-3">Nenhum item no carrinho.</p>
            ) : (
              cart.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-lg">
                  <span className="font-medium text-slate-800">
                    {item.qty}x {item.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{formatBRL(item.qty * item.unit_price)}</span>
                    <button
                      onClick={() => setCart(cart.filter((_, i) => i !== idx))}
                      className="text-rose-500 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="border-t border-slate-200 pt-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">Total:</span>
              <span className="text-xl font-bold text-emerald-700">{formatBRL(cartTotal)}</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option>PIX</option>
                <option>Dinheiro</option>
                <option>Cartão Crédito</option>
                <option>Cartão Débito</option>
              </select>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handleCheckout}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
              >
                Finalizar Venda
              </button>
            </div>
          </div>
        </section>

        {/* Transactions Table */}
        <section className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <CircleDollarSign className="h-4 w-4 text-emerald-600" /> Fluxo de Caixa
          </h2>
          <div className="divide-y divide-slate-100">
            {transactions.map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        tx.type === "Entrada" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {tx.type}
                    </span>
                    <span className="text-xs font-semibold text-slate-700">{tx.category}</span>
                    <span className="text-[11px] text-slate-400">{tx.payment_method}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 mt-0.5">{tx.description}</p>
                  <p className="text-xs text-slate-400">{formatDateTimeBR(tx.occurred_at)}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`font-bold text-sm ${
                      tx.type === "Entrada" ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {tx.type === "Entrada" ? "+" : "-"} {formatBRL(tx.amount)}
                  </span>
                  <button
                    onClick={() => deleteTx(tx.id)}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Modal Despesa */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Plus className="h-4 w-4 text-rose-600" /> Lançar Despesa / Saída
            </h2>
            <form onSubmit={handleSaveExpense} className="space-y-3">
              <select
                value={expenseForm.category}
                onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option>Fornecedor / Estoque</option>
                <option>Despesa Fixa</option>
                <option>Combustível / Deslocamento</option>
                <option>Outros</option>
              </select>
              <input
                required
                placeholder="Descrição da despesa"
                value={expenseForm.description}
                onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="Valor (R$)"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: Number(e.target.value) })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <select
                  value={expenseForm.payment_method}
                  onChange={(e) => setExpenseForm({ ...expenseForm, payment_method: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option>PIX</option>
                  <option>Transferência</option>
                  <option>Dinheiro</option>
                  <option>Cartão Crédito</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-medium">
                  Registrar Saída
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
