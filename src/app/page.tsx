"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppLayout from "@/components/AppLayout";
import StatCard from "@/components/StatCard";
import { formatCurrency } from "@/lib/utils";

interface DashboardData {
  vehiclesCount: number;
  companiesCount: number;
  employeesCount: number;
  totalRevenue: number;
  totalDebt: number;
  upcomingMaintenance: { vehicle_name: string; scheduled_date: string; description: string | null }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    async function load() {
      const [vehicles, companies, employees, maintenance] = await Promise.all([
        fetch("/api/vehicles").then((r) => r.json()),
        fetch("/api/companies").then((r) => r.json()),
        fetch("/api/employees").then((r) => r.json()),
        fetch("/api/monthly-costs").then((r) => r.json()),
      ]);

      const now = new Date();
      const from = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
      const to = now.toISOString().split("T")[0];

      const report = await fetch(`/api/reports?from=${from}&to=${to}`).then((r) => r.json());

      const totalDebt = companies.reduce((s: number, c: { balance: number }) => s + Math.max(0, c.balance), 0);

      const upcoming = (maintenance.maintenance || [])
        .filter((m: { is_completed: number; scheduled_date: string }) => !m.is_completed && m.scheduled_date >= to)
        .slice(0, 5);

      setData({
        vehiclesCount: vehicles.length,
        companiesCount: companies.length,
        employeesCount: employees.employees?.length || 0,
        totalRevenue: report.totals?.revenue || 0,
        totalDebt,
        upcomingMaintenance: upcoming,
      });
    }
    load();
  }, []);

  return (
    <AppLayout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">لوحة التحكم</h1>
        <p className="text-slate-500 mt-1">نظرة عامة على نشاطك</p>
      </div>

      {data ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard title="عدد العربيات" value={String(data.vehiclesCount)} color="blue" />
            <StatCard title="عدد الشركات" value={String(data.companiesCount)} color="blue" />
            <StatCard title="عدد الموظفين" value={String(data.employeesCount)} color="blue" />
            <StatCard
              title="إيرادات الشهر"
              value={formatCurrency(data.totalRevenue)}
              color="green"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="font-bold text-lg mb-4 text-slate-800">مديونيات الشركات</h2>
              <StatCard
                title="إجمالي المستحق"
                value={formatCurrency(data.totalDebt)}
                subtitle="مبالغ آجلة لم تُسدَّد بعد"
                color="amber"
              />
              <Link
                href="/companies"
                className="mt-4 inline-block text-emerald-600 hover:text-emerald-700 text-sm font-medium"
              >
                عرض حسابات الشركات ←
              </Link>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="font-bold text-lg mb-4 text-slate-800">مواعيد صيانة قادمة</h2>
              {data.upcomingMaintenance.length === 0 ? (
                <p className="text-slate-400 text-sm">لا توجد مواعيد صيانة قادمة</p>
              ) : (
                <ul className="space-y-3">
                  {data.upcomingMaintenance.map((m, i) => (
                    <li key={i} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                      <div>
                        <p className="font-medium text-slate-700">{m.vehicle_name}</p>
                        <p className="text-sm text-slate-500">{m.description || "صيانة دورية"}</p>
                      </div>
                      <span className="text-sm text-amber-600 font-medium">{m.scheduled_date}</span>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                href="/monthly-expenses"
                className="mt-4 inline-block text-emerald-600 hover:text-emerald-700 text-sm font-medium"
              >
                إدارة المصاريف الشهرية ←
              </Link>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              href="/vehicles"
              className="bg-emerald-600 hover:bg-emerald-700 text-white p-6 rounded-xl text-center transition-colors"
            >
              <span className="text-3xl block mb-2">🚗</span>
              <span className="font-bold">إدارة العربيات</span>
            </Link>
            <Link
              href="/companies"
              className="bg-blue-600 hover:bg-blue-700 text-white p-6 rounded-xl text-center transition-colors"
            >
              <span className="text-3xl block mb-2">🏢</span>
              <span className="font-bold">إدارة الشركات</span>
            </Link>
            <Link
              href="/employees"
              className="bg-purple-600 hover:bg-purple-700 text-white p-6 rounded-xl text-center transition-colors"
            >
              <span className="text-3xl block mb-2">👥</span>
              <span className="font-bold">إدارة الموظفين</span>
            </Link>
          </div>
        </>
      ) : (
        <div className="text-center py-20 text-slate-400">جاري التحميل...</div>
      )}
    </AppLayout>
  );
}
