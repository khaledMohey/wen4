import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const db = await getDb();

  let tripQuery = "SELECT COALESCE(SUM(amount), 0) as total FROM trips WHERE vehicle_id = ?";
  let expenseQuery = "SELECT COALESCE(SUM(amount), 0) as total FROM vehicle_expenses WHERE vehicle_id = ?";
  const tripParams: (string | number)[] = [id];
  const expenseParams: (string | number)[] = [id];

  if (from && to) {
    tripQuery += " AND trip_date BETWEEN ? AND ?";
    expenseQuery += " AND expense_date BETWEEN ? AND ?";
    tripParams.push(from, to);
    expenseParams.push(from, to);
  }

  const revenue = ((await db.prepare(tripQuery).get(...tripParams)) as { total: number }).total;
  const dailyExpenses = ((await db.prepare(expenseQuery).get(...expenseParams)) as { total: number }).total;

  return NextResponse.json({
    revenue,
    dailyExpenses,
    totalExpenses: dailyExpenses,
    profit: revenue - dailyExpenses,
  });
}
