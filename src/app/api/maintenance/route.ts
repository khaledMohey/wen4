import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { MaintenanceSchedule } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { vehicle_id, scheduled_date, description } = body;

  if (!vehicle_id || !scheduled_date) {
    return NextResponse.json({ error: "العربية وتاريخ الصيانة مطلوبان" }, { status: 400 });
  }

  const db = await getDb();
  const result = await db
    .prepare(
      "INSERT INTO maintenance_schedules (vehicle_id, scheduled_date, description) VALUES (?, ?, ?)"
    )
    .run(vehicle_id, scheduled_date, description || null);

  const schedule = (await db.prepare("SELECT * FROM maintenance_schedules WHERE id = ?").get(result.lastInsertRowid)) as MaintenanceSchedule;
  return NextResponse.json(schedule, { status: 201 });
}

export async function PUT(request: NextRequest) {
  const body = await request.json();
  const { id, is_completed, completed_date, scheduled_date, description } = body;

  const db = await getDb();
  await db.prepare(
    "UPDATE maintenance_schedules SET is_completed = ?, completed_date = ?, scheduled_date = ?, description = ? WHERE id = ?"
  ).run(
    is_completed ? 1 : 0,
    completed_date || null,
    scheduled_date,
    description || null,
    id
  );

  const schedule = (await db.prepare("SELECT * FROM maintenance_schedules WHERE id = ?").get(id)) as MaintenanceSchedule;
  return NextResponse.json(schedule);
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرف مطلوب" }, { status: 400 });

  const db = await getDb();
  await db.prepare("DELETE FROM maintenance_schedules WHERE id = ?").run(id);
  return NextResponse.json({ success: true });
}
