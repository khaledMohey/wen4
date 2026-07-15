"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/components/AppLayout";
import Modal from "@/components/Modal";
import { formatCurrency, todayDate, MONTHS_AR } from "@/lib/utils";

interface EmployeeRow {
  id: number;
  name: string;
  phone: string | null;
  salary: number;
  start_date: string;
  is_frozen: number;
  workDays: number;
  daysInMonth: number;
  dailyRate: number;
  earnedSalary: number;
  totalDeductions: number;
  netSalary: number;
  isCurrentlyFrozen: boolean;
}

export default function EmployeesPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeductionModal, setShowDeductionModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeRow | null>(null);

  const [addForm, setAddForm] = useState({
    name: "",
    phone: "",
    salary: "",
    start_date: todayDate(),
    notes: "",
  });

  const [deductionForm, setDeductionForm] = useState({
    amount: "",
    reason: "",
    deduction_date: todayDate(),
  });

  async function load() {
    const res = await fetch(`/api/employees?month=${month}&year=${year}`);
    const data = await res.json();
    setEmployees(data.employees);
  }

  useEffect(() => {
    load();
  }, [month, year]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...addForm,
        salary: parseFloat(addForm.salary) || 0,
      }),
    });
    setShowAddModal(false);
    setAddForm({ name: "", phone: "", salary: "", start_date: todayDate(), notes: "" });
    load();
  }

  async function handleDeduction(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEmployee) return;
    await fetch(`/api/employees/${selectedEmployee.id}/deductions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: parseFloat(deductionForm.amount),
        reason: deductionForm.reason,
        deduction_date: deductionForm.deduction_date,
        month,
        year,
      }),
    });
    setShowDeductionModal(false);
    setDeductionForm({ amount: "", reason: "", deduction_date: todayDate() });
    setSelectedEmployee(null);
    load();
  }

  async function toggleFreeze(emp: EmployeeRow) {
    const endpoint = emp.isCurrentlyFrozen ? "unfreeze" : "freeze";
    await fetch(`/api/employees/${emp.id}/${endpoint}`, { method: "POST" });
    load();
  }

  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - 2 + i);

  return (
    <AppLayout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">الموظفين</h1>
          <p className="text-slate-500 mt-1">إدارة الموظفين وأيام العمل والخصومات</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-2.5 rounded-lg font-medium"
        >
          + إضافة موظف
        </button>
      </div>

      <div className="bg-white rounded-xl p-5 mb-6 flex gap-4 items-end">
        <div>
          <label className="block text-sm font-medium mb-1">الشهر</label>
          <select value={month} onChange={(e) => setMonth(parseInt(e.target.value))} className="border rounded-lg px-3 py-2">
            {MONTHS_AR.map((m, i) => (
              <option key={i} value={i + 1}>{m}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">السنة</label>
          <select value={year} onChange={(e) => setYear(parseInt(e.target.value))} className="border rounded-lg px-3 py-2">
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      {employees.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center text-slate-400">
          <p className="text-4xl mb-4">👥</p>
          <p>لا يوجد موظفين مسجلين</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
          <table className="w-full text-sm min-w-[900px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-right p-3">الموظف</th>
                <th className="text-right p-3">تاريخ البدء</th>
                <th className="text-right p-3">الراتب</th>
                <th className="text-right p-3">أيام العمل</th>
                <th className="text-right p-3">المستحق</th>
                <th className="text-right p-3">الخصومات</th>
                <th className="text-right p-3">الصافي</th>
                <th className="text-right p-3">الحالة</th>
                <th className="text-right p-3">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp.id} className="border-t hover:bg-slate-50">
                  <td className="p-3">
                    <p className="font-medium">{emp.name}</p>
                    {emp.phone && <p className="text-xs text-slate-500">{emp.phone}</p>}
                  </td>
                  <td className="p-3">{emp.start_date}</td>
                  <td className="p-3">{formatCurrency(emp.salary)}</td>
                  <td className="p-3">
                    <span className="font-bold text-blue-600">{emp.workDays}</span>
                    <span className="text-slate-400"> / {emp.daysInMonth}</span>
                  </td>
                  <td className="p-3">{formatCurrency(emp.earnedSalary)}</td>
                  <td className="p-3 text-red-600">{formatCurrency(emp.totalDeductions)}</td>
                  <td className="p-3 font-bold text-emerald-600">{formatCurrency(emp.netSalary)}</td>
                  <td className="p-3">
                    {emp.isCurrentlyFrozen ? (
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs font-medium">مجمد ❄️</span>
                    ) : (
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded text-xs font-medium">نشط ✓</span>
                    )}
                  </td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => toggleFreeze(emp)}
                        className={`text-xs px-2 py-1 rounded font-medium ${
                          emp.isCurrentlyFrozen
                            ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                            : "bg-blue-100 text-blue-700 hover:bg-blue-200"
                        }`}
                      >
                        {emp.isCurrentlyFrozen ? "تفعيل" : "تجميد"}
                      </button>
                      <button
                        onClick={() => {
                          setSelectedEmployee(emp);
                          setShowDeductionModal(true);
                        }}
                        className="text-xs px-2 py-1 rounded font-medium bg-red-100 text-red-700 hover:bg-red-200"
                      >
                        خصم
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="إضافة موظف جديد">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">الاسم *</label>
            <input required value={addForm.name} onChange={(e) => setAddForm({ ...addForm, name: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">الهاتف</label>
            <input value={addForm.phone} onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">الراتب الشهري</label>
            <input type="number" min="0" value={addForm.salary} onChange={(e) => setAddForm({ ...addForm, salary: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">تاريخ بدء العمل *</label>
            <input type="date" required value={addForm.start_date} onChange={(e) => setAddForm({ ...addForm, start_date: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
          </div>
          <button type="submit" className="w-full bg-purple-600 text-white py-2.5 rounded-lg font-medium">حفظ</button>
        </form>
      </Modal>

      <Modal
        isOpen={showDeductionModal}
        onClose={() => {
          setShowDeductionModal(false);
          setSelectedEmployee(null);
        }}
        title={`خصم - ${selectedEmployee?.name || ""}`}
      >
        <form onSubmit={handleDeduction} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">مبلغ الخصم *</label>
            <input type="number" required min="0" step="0.01" value={deductionForm.amount} onChange={(e) => setDeductionForm({ ...deductionForm, amount: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">السبب</label>
            <input value={deductionForm.reason} onChange={(e) => setDeductionForm({ ...deductionForm, reason: e.target.value })} className="w-full border rounded-lg px-3 py-2" placeholder="مثال: غياب بدون إذن" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">التاريخ</label>
            <input type="date" value={deductionForm.deduction_date} onChange={(e) => setDeductionForm({ ...deductionForm, deduction_date: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
          </div>
          <button type="submit" className="w-full bg-red-500 text-white py-2.5 rounded-lg font-medium">تسجيل الخصم</button>
        </form>
      </Modal>
    </AppLayout>
  );
}
