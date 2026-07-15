import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { EmployeeDeduction } from "@/lib/types";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();
  const { amount, reason, deduction_date, month, year } = body;

  if (!amount || !deduction_date || !month || !year) {
    return NextResponse.json({ error: "بيانات الخصم غير مكتملة" }, { status: 400 });
  }

  const db = await getDb();
  const result = await db
    .prepare(
      "INSERT INTO employee_deductions (employee_id, amount, reason, deduction_date, month, year) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .run(id, amount, reason || null, deduction_date, month, year);

  const deduction = (await db.prepare("SELECT * FROM employee_deductions WHERE id = ?").get(result.lastInsertRowid)) as EmployeeDeduction;
  return NextResponse.json(deduction, { status: 201 });
}
