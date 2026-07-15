import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { VehicleExpense } from "@/lib/types";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const db = await getDb();
  const expenses = (await db
    .prepare("SELECT * FROM vehicle_expenses WHERE vehicle_id = ? ORDER BY expense_date DESC, expense_time DESC")
    .all(id)) as VehicleExpense[];
  return NextResponse.json(expenses);
}

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();
  const db = await getDb();

  const vehicle = await db.prepare("SELECT id FROM vehicles WHERE id = ?").get(id);
  if (!vehicle) return NextResponse.json({ error: "العربية غير موجودة" }, { status: 404 });

  const { category, amount, description, expense_date, expense_time } = body;
  if (!category || !amount || !expense_date || !expense_time) {
    return NextResponse.json({ error: "بيانات المصروف غير مكتملة" }, { status: 400 });
  }

  const result = await db
    .prepare(
      "INSERT INTO vehicle_expenses (vehicle_id, category, amount, description, expense_date, expense_time) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .run(id, category, amount, description || null, expense_date, expense_time);

  const expense = (await db.prepare("SELECT * FROM vehicle_expenses WHERE id = ?").get(result.lastInsertRowid)) as VehicleExpense;
  return NextResponse.json(expense, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const expenseId = searchParams.get("expenseId");
  if (!expenseId) return NextResponse.json({ error: "معرف المصروف مطلوب" }, { status: 400 });

  const db = await getDb();
  await db.prepare("DELETE FROM vehicle_expenses WHERE id = ?").run(expenseId);
  return NextResponse.json({ success: true });
}
