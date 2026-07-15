"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/components/AppLayout";
import Modal from "@/components/Modal";
import StatCard from "@/components/StatCard";
import {
  formatCurrency,
  formatDate,
  todayDate,
  COST_TYPE_LABELS,
} from "@/lib/utils";
import type { Vehicle, MonthlyCost, MaintenanceSchedule } from "@/lib/types";

interface ReportItem {
  vehicle: { id: number; name: string; plate_number: string };
  revenue: number;
  dailyExpenses: number;
  monthlyExpenses: number;
  totalExpenses: number;
  profit: number;
  trips: { trip_date: string; destination: string; amount: number; company_name?: string }[];
  expenses: { type: string; label: string; amount: number; date: string; description: string | null }[];
}

export default function MonthlyExpensesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [costs, setCosts] = useState<MonthlyCost[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceSchedule[]>([]);
  const [report, setReport] = useState<ReportItem[]>([]);
  const [totals, setTotals] = useState({ revenue: 0, dailyExpenses: 0, monthlyExpenses: 0, totalExpenses: 0, profit: 0 });

  const now = new Date();
  const [from, setFrom] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`);
  const [to, setTo] = useState(todayDate());
  const [selectedVehicle, setSelectedVehicle] = useState("");
  const [expandedVehicle, setExpandedVehicle] = useState<number | null>(null);

  const [showCostModal, setShowCostModal] = useState(false);
  const [showMaintModal, setShowMaintModal] = useState(false);
  const [activeSection, setActiveSection] = useState<"report" | "costs" | "maintenance">("report");

  const [costForm, setCostForm] = useState({
    vehicle_id: "",
    cost_type: "rent" as "rent" | "maintenance" | "monthly_expense",
    amount: "",
    description: "",
    cost_date: todayDate(),
  });

  const [maintForm, setMaintForm] = useState({
    vehicle_id: "",
    scheduled_date: todayDate(),
    description: "",
  });

  async function loadCosts() {
    const res = await fetch("/api/monthly-costs");
    const data = await res.json();
    setCosts(data.costs);
    setMaintenance(data.maintenance);
  }

  async function loadReport() {
    let url = `/api/reports?from=${from}&to=${to}`;
    if (selectedVehicle) url += `&vehicleId=${selectedVehicle}`;
    const res = await fetch(url);
    const data = await res.json();
    setReport(data.report);
    setTotals(data.totals);
  }

  useEffect(() => {
    fetch("/api/vehicles").then((r) => r.json()).then(setVehicles);
    loadCosts();
  }, []);

  useEffect(() => {
    loadReport();
  }, [from, to, selectedVehicle]);

  async function handleCostSubmit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/monthly-costs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...costForm, amount: parseFloat(costForm.amount), vehicle_id: parseInt(costForm.vehicle_id) }),
    });
    setShowCostModal(false);
    setCostForm({ vehicle_id: "", cost_type: "rent", amount: "", description: "", cost_date: todayDate() });
    loadCosts();
    loadReport();
  }

  async function handleMaintSubmit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/maintenance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...maintForm, vehicle_id: parseInt(maintForm.vehicle_id) }),
    });
    setShowMaintModal(false);
    setMaintForm({ vehicle_id: "", scheduled_date: todayDate(), description: "" });
    loadCosts();
  }

  async function completeMaintenance(id: number) {
    const item = maintenance.find((m) => m.id === id);
    if (!item) return;
    await fetch("/api/maintenance", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...item, is_completed: true, completed_date: todayDate() }),
    });
    loadCosts();
  }

  return (
    <AppLayout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">المصاريف الشهرية</h1>
          <p className="text-slate-500 mt-1">إيجار، صيانة، مصاريف شهرية وتقارير الربح</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowCostModal(true)}
            className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            + مصروف شهري
          </button>
          <button
            onClick={() => setShowMaintModal(true)}
            className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            + موعد صيانة
          </button>
        </div>
      </div>

      <div className="flex gap-2 mb-6">
        {(["report", "costs", "maintenance"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setActiveSection(s)}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              activeSection === s ? "bg-slate-800 text-white" : "bg-white text-slate-600"
            }`}
          >
            {s === "report" ? "تقرير الربح" : s === "costs" ? "المصاريف المسجلة" : "مواعيد الصيانة"}
          </button>
        ))}
      </div>

      {activeSection === "report" && (
        <>
          <div className="bg-white rounded-xl p-5 mb-6 flex flex-wrap gap-4 items-end">
            <div>
              <label className="block text-sm font-medium mb-1">من تاريخ</label>
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="border rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">إلى تاريخ</label>
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="border rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">العربية</label>
              <select value={selectedVehicle} onChange={(e) => setSelectedVehicle(e.target.value)} className="border rounded-lg px-3 py-2">
                <option value="">كل العربيات</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
            <StatCard title="الإيرادات" value={formatCurrency(totals.revenue)} color="green" />
            <StatCard title="مصاريف يومية" value={formatCurrency(totals.dailyExpenses)} color="red" />
            <StatCard title="مصاريف شهرية" value={formatCurrency(totals.monthlyExpenses)} color="red" />
            <StatCard title="إجمالي المصاريف" value={formatCurrency(totals.totalExpenses)} color="red" />
            <StatCard title="صافي الربح" value={formatCurrency(totals.profit)} color={totals.profit >= 0 ? "green" : "red"} />
          </div>

          <div className="space-y-4">
            {report.map((r) => (
              <div key={r.vehicle.id} className="bg-white rounded-xl shadow-sm overflow-hidden">
                <button
                  onClick={() => setExpandedVehicle(expandedVehicle === r.vehicle.id ? null : r.vehicle.id)}
                  className="w-full flex items-center justify-between p-5 hover:bg-slate-50"
                >
                  <div className="text-right">
                    <h3 className="font-bold text-slate-800">{r.vehicle.name}</h3>
                    <p className="text-sm text-slate-500">{r.vehicle.plate_number}</p>
                  </div>
                  <div className="flex gap-6 text-sm">
                    <div>
                      <span className="text-slate-500">إيرادات: </span>
                      <span className="text-emerald-600 font-bold">{formatCurrency(r.revenue)}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">مصاريف: </span>
                      <span className="text-red-600 font-bold">{formatCurrency(r.totalExpenses)}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">ربح: </span>
                      <span className={`font-bold ${r.profit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                        {formatCurrency(r.profit)}
                      </span>
                    </div>
                    <span className="text-slate-400">{expandedVehicle === r.vehicle.id ? "▲" : "▼"}</span>
                  </div>
                </button>
                {expandedVehicle === r.vehicle.id && (
                  <div className="border-t p-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-medium mb-2 text-emerald-700">المشاوير ({r.trips.length})</h4>
                      {r.trips.length === 0 ? (
                        <p className="text-slate-400 text-sm">لا توجد مشاوير</p>
                      ) : (
                        <ul className="space-y-1 text-sm max-h-48 overflow-y-auto">
                          {r.trips.map((t, i) => (
                            <li key={i} className="flex justify-between p-2 bg-slate-50 rounded">
                              <span>{t.destination} - {formatDate(t.trip_date)}</span>
                              <span className="text-emerald-600 font-medium">{formatCurrency(t.amount)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div>
                      <h4 className="font-medium mb-2 text-red-700">المصاريف ({r.expenses.length})</h4>
                      {r.expenses.length === 0 ? (
                        <p className="text-slate-400 text-sm">لا توجد مصاريف</p>
                      ) : (
                        <ul className="space-y-1 text-sm max-h-48 overflow-y-auto">
                          {r.expenses.map((e, i) => (
                            <li key={i} className="flex justify-between p-2 bg-slate-50 rounded">
                              <span>
                                {e.type === "monthly" ? COST_TYPE_LABELS[e.label] || e.label : e.label}
                                {" "}- {formatDate(e.date)}
                              </span>
                              <span className="text-red-600 font-medium">{formatCurrency(e.amount)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {activeSection === "costs" && (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {costs.length === 0 ? (
            <p className="p-8 text-center text-slate-400">لا توجد مصاريف شهرية مسجلة</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-right p-3">العربية</th>
                  <th className="text-right p-3">النوع</th>
                  <th className="text-right p-3">التاريخ</th>
                  <th className="text-right p-3">الوصف</th>
                  <th className="text-right p-3">المبلغ</th>
                </tr>
              </thead>
              <tbody>
                {costs.map((c) => (
                  <tr key={c.id} className="border-t">
                    <td className="p-3">{c.vehicle_name}</td>
                    <td className="p-3">{COST_TYPE_LABELS[c.cost_type]}</td>
                    <td className="p-3">{formatDate(c.cost_date)}</td>
                    <td className="p-3 text-slate-500">{c.description || "—"}</td>
                    <td className="p-3 text-red-600 font-bold">{formatCurrency(c.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeSection === "maintenance" && (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {maintenance.length === 0 ? (
            <p className="p-8 text-center text-slate-400">لا توجد مواعيد صيانة</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-right p-3">العربية</th>
                  <th className="text-right p-3">موعد الصيانة</th>
                  <th className="text-right p-3">الوصف</th>
                  <th className="text-right p-3">الحالة</th>
                  <th className="text-right p-3"></th>
                </tr>
              </thead>
              <tbody>
                {maintenance.map((m) => (
                  <tr key={m.id} className="border-t">
                    <td className="p-3">{m.vehicle_name}</td>
                    <td className="p-3">{formatDate(m.scheduled_date)}</td>
                    <td className="p-3 text-slate-500">{m.description || "—"}</td>
                    <td className="p-3">
                      {m.is_completed ? (
                        <span className="text-emerald-600 font-medium">تمت ✓</span>
                      ) : (
                        <span className="text-amber-600 font-medium">قادمة</span>
                      )}
                    </td>
                    <td className="p-3">
                      {!m.is_completed && (
                        <button
                          onClick={() => completeMaintenance(m.id)}
                          className="text-emerald-600 hover:text-emerald-700 text-xs font-medium"
                        >
                          تمت الصيانة
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <Modal isOpen={showCostModal} onClose={() => setShowCostModal(false)} title="تسجيل مصروف شهري">
        <form onSubmit={handleCostSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">العربية *</label>
            <select required value={costForm.vehicle_id} onChange={(e) => setCostForm({ ...costForm, vehicle_id: e.target.value })} className="w-full border rounded-lg px-3 py-2">
              <option value="">اختر العربية</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>{v.name} - {v.plate_number}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">نوع المصروف</label>
            <select value={costForm.cost_type} onChange={(e) => setCostForm({ ...costForm, cost_type: e.target.value as "rent" | "maintenance" | "monthly_expense" })} className="w-full border rounded-lg px-3 py-2">
              <option value="rent">إيجار</option>
              <option value="maintenance">صيانة</option>
              <option value="monthly_expense">مصروف شهري</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">المبلغ *</label>
            <input type="number" required min="0" step="0.01" value={costForm.amount} onChange={(e) => setCostForm({ ...costForm, amount: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">التاريخ</label>
            <input type="date" value={costForm.cost_date} onChange={(e) => setCostForm({ ...costForm, cost_date: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">الوصف</label>
            <input value={costForm.description} onChange={(e) => setCostForm({ ...costForm, description: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
          </div>
          <button type="submit" className="w-full bg-red-500 text-white py-2.5 rounded-lg font-medium">حفظ</button>
        </form>
      </Modal>

      <Modal isOpen={showMaintModal} onClose={() => setShowMaintModal(false)} title="جدولة موعد صيانة">
        <form onSubmit={handleMaintSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">العربية *</label>
            <select required value={maintForm.vehicle_id} onChange={(e) => setMaintForm({ ...maintForm, vehicle_id: e.target.value })} className="w-full border rounded-lg px-3 py-2">
              <option value="">اختر العربية</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">موعد الصيانة *</label>
            <input type="date" required value={maintForm.scheduled_date} onChange={(e) => setMaintForm({ ...maintForm, scheduled_date: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">الوصف</label>
            <input value={maintForm.description} onChange={(e) => setMaintForm({ ...maintForm, description: e.target.value })} className="w-full border rounded-lg px-3 py-2" placeholder="مثال: تغيير زيت + فلاتر" />
          </div>
          <button type="submit" className="w-full bg-amber-500 text-white py-2.5 rounded-lg font-medium">حفظ</button>
        </form>
      </Modal>
    </AppLayout>
  );
}
