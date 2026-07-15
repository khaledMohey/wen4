import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { MonthlyCost, MaintenanceSchedule } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const vehicleId = searchParams.get("vehicleId");

  const db = await getDb();

  let costQuery = `SELECT mc.*, v.name as vehicle_name FROM monthly_costs mc
    JOIN vehicles v ON mc.vehicle_id = v.id WHERE 1=1`;
  const params: (string | number)[] = [];

  if (vehicleId) {
    costQuery += " AND mc.vehicle_id = ?";
    params.push(vehicleId);
  }
  if (from && to) {
    costQuery += " AND mc.cost_date BETWEEN ? AND ?";
    params.push(from, to);
  }
  costQuery += " ORDER BY mc.cost_date DESC";

  const costs = (await db.prepare(costQuery).all(...params)) as MonthlyCost[];

  const maintenance = (await db
    .prepare(
      `SELECT ms.*, v.name as vehicle_name FROM maintenance_schedules ms
       JOIN vehicles v ON ms.vehicle_id = v.id
       ORDER BY ms.scheduled_date ASC`
    )
    .all()) as MaintenanceSchedule[];

  return NextResponse.json({ costs, maintenance });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { vehicle_id, cost_type, amount, description, cost_date } = body;

  if (!vehicle_id || !cost_type || !amount || !cost_date) {
    return NextResponse.json({ error: "بيانات المصروف غير مكتملة" }, { status: 400 });
  }

  const db = await getDb();
  const result = await db
    .prepare(
      "INSERT INTO monthly_costs (vehicle_id, cost_type, amount, description, cost_date) VALUES (?, ?, ?, ?, ?)"
    )
    .run(vehicle_id, cost_type, amount, description || null, cost_date);

  const cost = (await db
    .prepare(
      `SELECT mc.*, v.name as vehicle_name FROM monthly_costs mc
       JOIN vehicles v ON mc.vehicle_id = v.id WHERE mc.id = ?`
    )
    .get(result.lastInsertRowid)) as MonthlyCost;

  return NextResponse.json(cost, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرف مطلوب" }, { status: 400 });

  const db = await getDb();
  await db.prepare("DELETE FROM monthly_costs WHERE id = ?").run(id);
  return NextResponse.json({ success: true });
}
