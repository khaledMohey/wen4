import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const vehicleId = searchParams.get("vehicleId");

  if (!from || !to) {
    return NextResponse.json({ error: "فترة التاريخ مطلوبة" }, { status: 400 });
  }

  const db = await getDb();

  const vehicles = vehicleId
    ? ((await db.prepare("SELECT * FROM vehicles WHERE id = ?").all(vehicleId)) as {
        id: number;
        name: string;
        plate_number: string;
      }[])
    : ((await db.prepare("SELECT * FROM vehicles ORDER BY name").all()) as {
        id: number;
        name: string;
        plate_number: string;
      }[]);

  const report = await Promise.all(
    vehicles.map(async (v) => {
      const revenue = (
        (await db
          .prepare(
            `SELECT COALESCE(SUM(amount), 0) as total FROM trips
           WHERE vehicle_id = ? AND trip_date BETWEEN ? AND ?`
          )
          .get(v.id, from, to)) as { total: number }
      ).total;

      const dailyExpenses = (
        (await db
          .prepare(
            `SELECT COALESCE(SUM(amount), 0) as total FROM vehicle_expenses
           WHERE vehicle_id = ? AND expense_date BETWEEN ? AND ?`
          )
          .get(v.id, from, to)) as { total: number }
      ).total;

      const monthlyExpenses = (
        (await db
          .prepare(
            `SELECT COALESCE(SUM(amount), 0) as total FROM monthly_costs
           WHERE vehicle_id = ? AND cost_date BETWEEN ? AND ?`
          )
          .get(v.id, from, to)) as { total: number }
      ).total;

      const totalExpenses = dailyExpenses + monthlyExpenses;

      const trips = await db
        .prepare(
          `SELECT t.*, c.name as company_name FROM trips t
         LEFT JOIN companies c ON t.company_id = c.id
         WHERE t.vehicle_id = ? AND t.trip_date BETWEEN ? AND ?
         ORDER BY t.trip_date DESC, t.trip_time DESC`
        )
        .all(v.id, from, to);

      const expenses = await db
        .prepare(
          `SELECT 'daily' as type, id, category as label, amount, expense_date as date, description
         FROM vehicle_expenses WHERE vehicle_id = ? AND expense_date BETWEEN ? AND ?
         UNION ALL
         SELECT 'monthly' as type, id, cost_type as label, amount, cost_date as date, description
         FROM monthly_costs WHERE vehicle_id = ? AND cost_date BETWEEN ? AND ?
         ORDER BY date DESC`
        )
        .all(v.id, from, to, v.id, from, to);

      return {
        vehicle: v,
        revenue,
        dailyExpenses,
        monthlyExpenses,
        totalExpenses,
        profit: revenue - totalExpenses,
        trips,
        expenses,
      };
    })
  );

  const totals = report.reduce(
    (acc, r) => ({
      revenue: acc.revenue + r.revenue,
      dailyExpenses: acc.dailyExpenses + r.dailyExpenses,
      monthlyExpenses: acc.monthlyExpenses + r.monthlyExpenses,
      totalExpenses: acc.totalExpenses + r.totalExpenses,
      profit: acc.profit + r.profit,
    }),
    { revenue: 0, dailyExpenses: 0, monthlyExpenses: 0, totalExpenses: 0, profit: 0 }
  );

  return NextResponse.json({ report, totals, from, to });
}
