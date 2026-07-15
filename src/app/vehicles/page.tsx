"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppLayout from "@/components/AppLayout";
import Modal from "@/components/Modal";
import type { Vehicle } from "@/lib/types";

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: "", plate_number: "", model: "", notes: "" });
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");

  async function load() {
    setLoadError("");
    const res = await fetch("/api/vehicles");
    const data = await res.json();
    if (!res.ok) {
      setVehicles([]);
      setLoadError(data.error || "فشل تحميل العربيات");
      return;
    }
    setVehicles(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "فشل الحفظ");
      return;
    }
    setShowModal(false);
    setForm({ name: "", plate_number: "", model: "", notes: "" });
    load();
  }

  return (
    <AppLayout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">العربيات</h1>
          <p className="text-slate-500 mt-1">سجل العربيات والرحلات والمصاريف اليومية</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors"
        >
          + إضافة عربية
        </button>
      </div>

      {loadError && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-5 mb-6 text-amber-900">
          <p className="font-bold mb-1">قاعدة البيانات غير جاهزة على Vercel</p>
          <p className="text-sm">{loadError}</p>
          <p className="text-sm mt-2">
            افتح{" "}
            <a href="/api/health" className="underline font-medium" target="_blank" rel="noreferrer">
              /api/health
            </a>{" "}
            للتأكد من الإعداد.
          </p>
        </div>
      )}

      {!loadError && vehicles.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center text-slate-400">
          <p className="text-4xl mb-4">🚗</p>
          <p>لا توجد عربيات مسجلة بعد</p>
          <button
            onClick={() => setShowModal(true)}
            className="mt-4 text-emerald-600 hover:text-emerald-700 font-medium"
          >
            أضف أول عربية
          </button>
        </div>
      ) : !loadError ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vehicles.map((v) => (
            <Link
              key={v.id}
              href={`/vehicles/${v.id}`}
              className="bg-white rounded-xl shadow-sm p-5 hover:shadow-md transition-shadow border border-slate-100"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-lg text-slate-800">{v.name}</h3>
                  <p className="text-emerald-600 font-mono mt-1">{v.plate_number}</p>
                  {v.model && <p className="text-sm text-slate-500 mt-1">{v.model}</p>}
                </div>
                <span className="text-3xl">🚗</span>
              </div>
              <p className="text-sm text-emerald-600 mt-4 font-medium">عرض التفاصيل ←</p>
            </Link>
          ))}
        </div>
      ) : null}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="إضافة عربية جديدة">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <p className="text-red-500 text-sm bg-red-50 p-3 rounded-lg">{error}</p>}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">اسم العربية *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="مثال: عربية 1"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">رقم اللوحة *</label>
            <input
              required
              value={form.plate_number}
              onChange={(e) => setForm({ ...form, plate_number: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="أ ب ج 1234"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">الموديل</label>
            <input
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">ملاحظات</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              rows={2}
            />
          </div>
          <button
            type="submit"
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-lg font-medium"
          >
            حفظ
          </button>
        </form>
      </Modal>
    </AppLayout>
  );
}
