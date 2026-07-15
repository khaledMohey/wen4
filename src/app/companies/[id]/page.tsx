"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/AppLayout";
import Modal from "@/components/Modal";
import StatCard from "@/components/StatCard";
import { formatCurrency, formatDate, todayDate } from "@/lib/utils";
import type { Company, Trip, CompanyPayment } from "@/lib/types";

export default function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [company, setCompany] = useState<Company | null>(null);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [payments, setPayments] = useState<CompanyPayment[]>([]);
  const [balance, setBalance] = useState(0);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    payment_date: todayDate(),
    notes: "",
    trip_id: "",
  });

  const load = useCallback(async () => {
    const res = await fetch(`/api/companies/${id}`);
    const data = await res.json();
    setCompany(data.company);
    setTrips(data.trips);
    setPayments(data.payments);
    setBalance(data.balance);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handlePayment(e: React.FormEvent) {
    e.preventDefault();
    await fetch(`/api/companies/${id}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: parseFloat(paymentForm.amount),
        payment_date: paymentForm.payment_date,
        notes: paymentForm.notes,
        trip_id: paymentForm.trip_id ? parseInt(paymentForm.trip_id) : null,
      }),
    });
    setShowPaymentModal(false);
    setPaymentForm({ amount: "", payment_date: todayDate(), notes: "", trip_id: "" });
    load();
  }

  if (!company) {
    return (
      <AppLayout>
        <div className="text-center py-20 text-slate-400">جاري التحميل...</div>
      </AppLayout>
    );
  }

  const creditTrips = trips.filter((t) => t.payment_type === "credit" || t.payment_type === "partial");

  return (
    <AppLayout>
      <Link href="/companies" className="text-blue-600 hover:text-blue-700 text-sm font-medium mb-4 inline-block">
        → العودة للشركات
      </Link>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{company.name}</h1>
          {company.phone && <p className="text-slate-500 mt-1">{company.phone}</p>}
          {company.address && <p className="text-slate-500 text-sm">{company.address}</p>}
        </div>
        <button
          onClick={() => setShowPaymentModal(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
        >
          + تسجيل دفعة
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <StatCard title="إجمالي المديونية" value={formatCurrency(balance + payments.reduce((s, p) => s + p.amount, 0))} color="amber" />
        <StatCard title="المسدَّد" value={formatCurrency(payments.reduce((s, p) => s + p.amount, 0))} color="green" />
        <StatCard title="المتبقي" value={formatCurrency(balance)} color={balance > 0 ? "red" : "green"} />
      </div>

      <h2 className="font-bold text-lg mb-3 text-slate-800">المشاوير الآجلة</h2>
      <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-8">
        {creditTrips.length === 0 ? (
          <p className="p-6 text-center text-slate-400">لا توجد مشاوير آجلة</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-right p-3">التاريخ</th>
                <th className="text-right p-3">العربية</th>
                <th className="text-right p-3">الوجهة</th>
                <th className="text-right p-3">المبلغ</th>
                <th className="text-right p-3">المدفوع</th>
                <th className="text-right p-3">المتبقي</th>
              </tr>
            </thead>
            <tbody>
              {creditTrips.map((t) => {
                const remaining = t.payment_type === "credit" ? t.amount : t.amount - t.paid_amount;
                return (
                  <tr key={t.id} className="border-t">
                    <td className="p-3">{formatDate(t.trip_date)}</td>
                    <td className="p-3">{t.vehicle_name}</td>
                    <td className="p-3">{t.destination}</td>
                    <td className="p-3">{formatCurrency(t.amount)}</td>
                    <td className="p-3 text-emerald-600">{formatCurrency(t.paid_amount)}</td>
                    <td className="p-3 text-amber-600 font-bold">{formatCurrency(remaining)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <h2 className="font-bold text-lg mb-3 text-slate-800">سجل الدفعات</h2>
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {payments.length === 0 ? (
          <p className="p-6 text-center text-slate-400">لا توجد دفعات مسجلة</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-right p-3">التاريخ</th>
                <th className="text-right p-3">المبلغ</th>
                <th className="text-right p-3">ملاحظات</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-t">
                  <td className="p-3">{formatDate(p.payment_date)}</td>
                  <td className="p-3 text-emerald-600 font-bold">{formatCurrency(p.amount)}</td>
                  <td className="p-3 text-slate-500">{p.notes || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal isOpen={showPaymentModal} onClose={() => setShowPaymentModal(false)} title="تسجيل دفعة تسديد">
        <form onSubmit={handlePayment} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">المبلغ *</label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              value={paymentForm.amount}
              onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">التاريخ</label>
            <input
              type="date"
              value={paymentForm.payment_date}
              onChange={(e) => setPaymentForm({ ...paymentForm, payment_date: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">ربط بمشوار (اختياري)</label>
            <select
              value={paymentForm.trip_id}
              onChange={(e) => setPaymentForm({ ...paymentForm, trip_id: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">— عام —</option>
              {creditTrips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.destination} - {formatDate(t.trip_date)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">ملاحظات</label>
            <input
              value={paymentForm.notes}
              onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          <button type="submit" className="w-full bg-emerald-600 text-white py-2.5 rounded-lg font-medium">
            تسجيل الدفعة
          </button>
        </form>
      </Modal>
    </AppLayout>
  );
}
