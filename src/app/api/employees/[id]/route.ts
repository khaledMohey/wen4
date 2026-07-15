import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { calculateWorkDays } from "@/lib/utils";
import type { Employee, EmployeeFreezePeriod, EmployeeDeduction } from "@/lib/types";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const db = await getDb();

  const employee = (await db.prepare("SELECT * FROM employees WHERE id = ?").get(id)) as Employee | undefined;
  if (!employee) return NextResponse.json({ error: "الموظف غير موجود" }, { status: 404 });

  const freezePeriods = (await db
    .prepare("SELECT * FROM employee_freeze_periods WHERE employee_id = ? ORDER BY frozen_from DESC")
    .all(id)) as EmployeeFreezePeriod[];

  const deductions = (await db
    .prepare("SELECT * FROM employee_deductions WHERE employee_id = ? ORDER BY deduction_date DESC")
    .all(id)) as EmployeeDeduction[];

  const now = new Date();
  const workDays = calculateWorkDays(
    employee.start_date,
    now.getMonth() + 1,
    now.getFullYear(),
    freezePeriods
  );

  return NextResponse.json({ employee, freezePeriods, deductions, workDays });
}

export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();
  const db = await getDb();

  await db.prepare("UPDATE employees SET name = ?, phone = ?, salary = ?, start_date = ?, notes = ? WHERE id = ?").run(
    body.name,
    body.phone || null,
    body.salary || 0,
    body.start_date,
    body.notes || null,
    id
  );

  const employee = (await db.prepare("SELECT * FROM employees WHERE id = ?").get(id)) as Employee;
  return NextResponse.json(employee);
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const db = await getDb();
  await db.prepare("DELETE FROM employees WHERE id = ?").run(id);
  return NextResponse.json({ success: true });
}
