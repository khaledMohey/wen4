"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/AppLayout";
import Modal from "@/components/Modal";
import StatCard from "@/components/StatCard";
import {
  formatCurrency,
  formatDate,
  todayDate,
  nowTime,
  EXPENSE_CATEGORIES,
  PAYMENT_TYPE_LABELS,
} from "@/lib/utils";
import type { Vehicle, Trip, VehicleExpense, Company } from "@/lib/types";

export default function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [expenses, setExpenses] = useState<VehicleExpense[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [stats, setStats] = useState({ revenue: 0, dailyExpenses: 0, profit: 0 });
  const [showTripModal, setShowTripModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [activeTab, setActiveTab] = useState<"trips" | "expenses">("trips");
  const [savingTrip, setSavingTrip] = useState(false);
  const [savingExpense, setSavingExpense] = useState(false);
  const tripSubmitting = useRef(false);
  const expenseSubmitting = useRef(false);

  const [tripForm, setTripForm] = useState({
    destination: "",
    amount: "",
    payment_type: "cash" as "cash" | "credit" | "partial",
    paid_amount: "",
    trip_date: todayDate(),
    trip_time: nowTime(),
    company_id: "",
    client_name: "",
    notes: "",
    trip_for: "client" as "client" | "company",
  });

  const [expenseForm, setExpenseForm] = useState({
    category: EXPENSE_CATEGORIES[0],
    amount: "",
    description: "",
    expense_date: todayDate(),
    expense_time: nowTime(),
  });

  const load = useCallback(async () => {
    const [vRes, tRes, eRes, cRes, sRes] = await Promise.all([
      fetch(`/api/vehicles/${id}`),
      fetch(`/api/vehicles/${id}/trips`),
      fetch(`/api/vehicles/${id}/expenses`),
      fetch("/api/companies"),
      fetch(`/api/vehicles/${id}/stats`),
    ]);
    setVehicle(await vRes.json());
    setTrips(await tRes.json());
    setExpenses(await eRes.json());
    setCompanies(await cRes.json());
    setStats(await sRes.json());
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleTripSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (tripSubmitting.current || savingTrip) return;
    tripSubmitting.current = true;
    setSavingTrip(true);
    try {
      const res = await fetch(`/api/vehicles/${id}/trips`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destination: tripForm.destination,
          amount: parseFloat(tripForm.amount),
          payment_type: tripForm.payment_type,
          paid_amount: tripForm.payment_type === "partial" ? parseFloat(tripForm.paid_amount) : 0,
          trip_date: tripForm.trip_date,
          trip_time: tripForm.trip_time,
          company_id: tripForm.trip_for === "company" ? parseInt(tripForm.company_id) : null,
          client_name: tripForm.trip_for === "client" ? tripForm.client_name : null,
          notes: tripForm.notes,
        }),
      });
      if (!res.ok) return;
      setShowTripModal(false);
      setTripForm({
        destination: "",
        amount: "",
        payment_type: "cash",
        paid_amount: "",
        trip_date: todayDate(),
        trip_time: nowTime(),
        company_id: "",
        client_name: "",
        notes: "",
        trip_for: "client",
      });
      await load();
    } finally {
      tripSubmitting.current = false;
      setSavingTrip(false);
    }
  }

  async function handleExpenseSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (expenseSubmitting.current || savingExpense) return;
    expenseSubmitting.current = true;
    setSavingExpense(true);
    try {
      const res = await fetch(`/api/vehicles/${id}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...expenseForm,
          amount: parseFloat(expenseForm.amount),
        }),
      });
      if (!res.ok) return;
      setShowExpenseModal(false);
      setExpenseForm({
        category: EXPENSE_CATEGORIES[0],
        amount: "",
        description: "",
        expense_date: todayDate(),
        expense_time: nowTime(),
      });
      await load();
    } finally {
      expenseSubmitting.current = false;
      setSavingExpense(false);
    }
  }

  if (!vehicle) {
    return (
      <AppLayout>
        <div className="text-center py-20 text-slate-400">جاري التحميل...</div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <Link href="/vehicles" className="text-emerald-600 hover:text-emerald-700 text-sm font-medium mb-4 inline-block">
        → العودة للعربيات
      </Link>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{vehicle.name}</h1>
          <p className="text-emerald-600 font-mono mt-1">{vehicle.plate_number}</p>
          {vehicle.model && <p className="text-slate-500 text-sm">{vehicle.model}</p>}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowTripModal(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            + تسجيل مشوار
          </button>
          <button
            onClick={() => setShowExpenseModal(true)}
            className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            + مصروف يومي
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <StatCard title="إجمالي الإيرادات" value={formatCurrency(stats.revenue)} color="green" />
        <StatCard title="المصاريف اليومية" value={formatCurrency(stats.dailyExpenses)} color="red" />
        <StatCard
          title="صافي الربح"
          value={formatCurrency(stats.profit)}
          subtitle="إيرادات - مصاريف يومية فقط"
          color={stats.profit >= 0 ? "green" : "red"}
        />
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6 text-sm text-amber-800">
        💡 هذه الصفحة تحسب الربح من المشاوير والمصاريف اليومية فقط. للتقرير الشامل (إيجار + صيانة + مصاريف شهرية) استخدم{" "}
        <Link href="/monthly-expenses" className="font-bold underline">
          المصاريف الشهرية
        </Link>
      </div>

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setActiveTab("trips")}
          className={`px-4 py-2 rounded-lg font-medium text-sm ${
            activeTab === "trips" ? "bg-emerald-600 text-white" : "bg-white text-slate-600"
          }`}
        >
          المشاوير ({trips.length})
        </button>
        <button
          onClick={() => setActiveTab("expenses")}
          className={`px-4 py-2 rounded-lg font-medium text-sm ${
            activeTab === "expenses" ? "bg-red-500 text-white" : "bg-white text-slate-600"
          }`}
        >
          المصاريف اليومية ({expenses.length})
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {activeTab === "trips" ? (
          trips.length === 0 ? (
            <p className="p-8 text-center text-slate-400">لا توجد مشاوير مسجلة</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="text-right p-3">التاريخ</th>
                  <th className="text-right p-3">الوقت</th>
                  <th className="text-right p-3">الوجهة</th>
                  <th className="text-right p-3">العميل/الشركة</th>
                  <th className="text-right p-3">المبلغ</th>
                  <th className="text-right p-3">الدفع</th>
                </tr>
              </thead>
              <tbody>
                {trips.map((t) => (
                  <tr key={t.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="p-3">{formatDate(t.trip_date)}</td>
                    <td className="p-3 font-mono">{t.trip_time}</td>
                    <td className="p-3 font-medium">{t.destination}</td>
                    <td className="p-3">{t.company_name || t.client_name || "—"}</td>
                    <td className="p-3 text-emerald-600 font-bold">{formatCurrency(t.amount)}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-medium ${
                          t.payment_type === "cash"
                            ? "bg-green-100 text-green-700"
                            : t.payment_type === "credit"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {PAYMENT_TYPE_LABELS[t.payment_type]}
                        {t.payment_type === "partial" && ` (${formatCurrency(t.paid_amount)} مدفوع)`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : expenses.length === 0 ? (
          <p className="p-8 text-center text-slate-400">لا توجد مصاريف يومية</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-right p-3">التاريخ</th>
                <th className="text-right p-3">الوقت</th>
                <th className="text-right p-3">البند</th>
                <th className="text-right p-3">الوصف</th>
                <th className="text-right p-3">المبلغ</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="p-3">{formatDate(e.expense_date)}</td>
                  <td className="p-3 font-mono">{e.expense_time}</td>
                  <td className="p-3 font-medium">{e.category}</td>
                  <td className="p-3 text-slate-500">{e.description || "—"}</td>
                  <td className="p-3 text-red-600 font-bold">{formatCurrency(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Trip Modal */}
      <Modal isOpen={showTripModal} onClose={() => setShowTripModal(false)} title="تسجيل مشوار جديد">
        <form onSubmit={handleTripSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">الوجهة *</label>
            <input
              required
              value={tripForm.destination}
              onChange={(e) => setTripForm({ ...tripForm, destination: e.target.value })}
              className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">التاريخ *</label>
              <input
                type="date"
                required
                value={tripForm.trip_date}
                onChange={(e) => setTripForm({ ...tripForm, trip_date: e.target.value })}
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">الوقت *</label>
              <input
                type="time"
                required
                value={tripForm.trip_time}
                onChange={(e) => setTripForm({ ...tripForm, trip_time: e.target.value })}
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">المبلغ *</label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              value={tripForm.amount}
              onChange={(e) => setTripForm({ ...tripForm, amount: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">نوع الدفع</label>
            <select
              value={tripForm.payment_type}
              onChange={(e) =>
                setTripForm({ ...tripForm, payment_type: e.target.value as "cash" | "credit" | "partial" })
              }
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="cash">كاش</option>
              <option value="credit">آجل (كامل)</option>
              <option value="partial">جزئي</option>
            </select>
          </div>
          {tripForm.payment_type === "partial" && (
            <div>
              <label className="block text-sm font-medium mb-1">المبلغ المدفوع</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={tripForm.paid_amount}
                onChange={(e) => setTripForm({ ...tripForm, paid_amount: e.target.value })}
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium mb-1">المشوار لـ</label>
            <div className="flex gap-4 mt-1">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={tripForm.trip_for === "client"}
                  onChange={() => setTripForm({ ...tripForm, trip_for: "client" })}
                />
                عميل
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={tripForm.trip_for === "company"}
                  onChange={() => setTripForm({ ...tripForm, trip_for: "company" })}
                />
                شركة
              </label>
            </div>
          </div>
          {tripForm.trip_for === "client" ? (
            <div>
              <label className="block text-sm font-medium mb-1">اسم العميل</label>
              <input
                value={tripForm.client_name}
                onChange={(e) => setTripForm({ ...tripForm, client_name: e.target.value })}
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium mb-1">الشركة</label>
              <select
                required
                value={tripForm.company_id}
                onChange={(e) => setTripForm({ ...tripForm, company_id: e.target.value })}
                className="w-full border rounded-lg px-3 py-2"
              >
                <option value="">اختر الشركة</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button
            type="submit"
            disabled={savingTrip}
            className="w-full bg-emerald-600 text-white py-2.5 rounded-lg font-medium disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {savingTrip ? "جاري الحفظ..." : "حفظ المشوار"}
          </button>
        </form>
      </Modal>

      {/* Expense Modal */}
      <Modal isOpen={showExpenseModal} onClose={() => setShowExpenseModal(false)} title="تسجيل مصروف يومي">
        <form onSubmit={handleExpenseSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">البند *</label>
            <select
              value={expenseForm.category}
              onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">المبلغ *</label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              value={expenseForm.amount}
              onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">التاريخ</label>
              <input
                type="date"
                value={expenseForm.expense_date}
                onChange={(e) => setExpenseForm({ ...expenseForm, expense_date: e.target.value })}
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">الوقت</label>
              <input
                type="time"
                value={expenseForm.expense_time}
                onChange={(e) => setExpenseForm({ ...expenseForm, expense_time: e.target.value })}
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">الوصف</label>
            <input
              value={expenseForm.description}
              onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          <button
            type="submit"
            disabled={savingExpense}
            className="w-full bg-red-500 text-white py-2.5 rounded-lg font-medium disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {savingExpense ? "جاري الحفظ..." : "حفظ المصروف"}
          </button>
        </form>
      </Modal>
    </AppLayout>
  );
}
