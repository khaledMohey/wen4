"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppLayout from "@/components/AppLayout";
import Modal from "@/components/Modal";
import { formatCurrency } from "@/lib/utils";

interface CompanyWithBalance {
  id: number;
  name: string;
  phone: string | null;
  address: string | null;
  balance: number;
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<CompanyWithBalance[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", address: "", notes: "" });

  async function load() {
    const res = await fetch("/api/companies");
    setCompanies(await res.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/companies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setShowModal(false);
    setForm({ name: "", phone: "", address: "", notes: "" });
    load();
  }

  const totalDebt = companies.reduce((s, c) => s + Math.max(0, c.balance), 0);

  return (
    <AppLayout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">الشركات</h1>
          <p className="text-slate-500 mt-1">إدارة الشركات وحسابات الآجل</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium"
        >
          + إضافة شركة
        </button>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 mb-6">
        <p className="text-amber-800 font-medium">إجمالي المديونيات المستحقة</p>
        <p className="text-2xl font-bold text-amber-900 mt-1">{formatCurrency(totalDebt)}</p>
      </div>

      {companies.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center text-slate-400">
          <p className="text-4xl mb-4">🏢</p>
          <p>لا توجد شركات مسجلة</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-right p-4">الشركة</th>
                <th className="text-right p-4">الهاتف</th>
                <th className="text-right p-4">العنوان</th>
                <th className="text-right p-4">الرصيد المستحق</th>
                <th className="text-right p-4"></th>
              </tr>
            </thead>
            <tbody>
              {companies.map((c) => (
                <tr key={c.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="p-4 font-medium">{c.name}</td>
                  <td className="p-4 text-slate-500">{c.phone || "—"}</td>
                  <td className="p-4 text-slate-500">{c.address || "—"}</td>
                  <td className="p-4">
                    <span
                      className={`font-bold ${c.balance > 0 ? "text-amber-600" : "text-emerald-600"}`}
                    >
                      {formatCurrency(c.balance)}
                    </span>
                  </td>
                  <td className="p-4">
                    <Link
                      href={`/companies/${c.id}`}
                      className="text-blue-600 hover:text-blue-700 font-medium"
                    >
                      الحساب ←
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="إضافة شركة جديدة">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">اسم الشركة *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">الهاتف</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">العنوان</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          <button type="submit" className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium">
            حفظ
          </button>
        </form>
      </Modal>
    </AppLayout>
  );
}
