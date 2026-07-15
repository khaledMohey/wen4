import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { calculateWorkDays } from "@/lib/utils";
import type { Employee, EmployeeFreezePeriod } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const month = parseInt(searchParams.get("month") || String(new Date().getMonth() + 1));
  const year = parseInt(searchParams.get("year") || String(new Date().getFullYear()));

  const db = await getDb();
  const employees = (await db.prepare("SELECT * FROM employees ORDER BY name").all()) as Employee[];

  const result = await Promise.all(
    employees.map(async (emp) => {
      const freezePeriods = (await db
        .prepare("SELECT * FROM employee_freeze_periods WHERE employee_id = ?")
        .all(emp.id)) as EmployeeFreezePeriod[];

      const workDays = calculateWorkDays(emp.start_date, month, year, freezePeriods);

      const deductions = (await db
        .prepare(
          "SELECT COALESCE(SUM(amount), 0) as total FROM employee_deductions WHERE employee_id = ? AND month = ? AND year = ?"
        )
        .get(emp.id, month, year)) as { total: number };

      const daysInMonth = new Date(year, month, 0).getDate();
      const dailyRate = emp.salary / daysInMonth;
      const earnedSalary = dailyRate * workDays;
      const netSalary = earnedSalary - deductions.total;

      return {
        ...emp,
        workDays,
        daysInMonth,
        dailyRate: Math.round(dailyRate * 100) / 100,
        earnedSalary: Math.round(earnedSalary * 100) / 100,
        totalDeductions: deductions.total,
        netSalary: Math.round(netSalary * 100) / 100,
        isCurrentlyFrozen: emp.is_frozen === 1,
      };
    })
  );

  return NextResponse.json({ employees: result, month, year });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, phone, salary, start_date, notes } = body;

  if (!name || !start_date) {
    return NextResponse.json({ error: "الاسم وتاريخ البدء مطلوبان" }, { status: 400 });
  }

  const db = await getDb();
  const result = await db
    .prepare("INSERT INTO employees (name, phone, salary, start_date, notes) VALUES (?, ?, ?, ?, ?)")
    .run(name, phone || null, salary || 0, start_date, notes || null);

  const employee = (await db.prepare("SELECT * FROM employees WHERE id = ?").get(result.lastInsertRowid)) as Employee;
  return NextResponse.json(employee, { status: 201 });
}
