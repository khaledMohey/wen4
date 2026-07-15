import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { Trip } from "@/lib/types";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const db = await getDb();
  const trips = (await db
    .prepare(
      `SELECT t.*, c.name as company_name
       FROM trips t
       LEFT JOIN companies c ON t.company_id = c.id
       WHERE t.vehicle_id = ?
       ORDER BY t.trip_date DESC, t.trip_time DESC`
    )
    .all(id)) as Trip[];
  return NextResponse.json(trips);
}

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();
  const db = await getDb();

  const vehicle = await db.prepare("SELECT id FROM vehicles WHERE id = ?").get(id);
  if (!vehicle) return NextResponse.json({ error: "العربية غير موجودة" }, { status: 404 });

  const {
    destination,
    amount,
    payment_type,
    paid_amount,
    trip_date,
    trip_time,
    company_id,
    client_name,
    notes,
  } = body;

  if (!destination || !amount || !payment_type || !trip_date || !trip_time) {
    return NextResponse.json({ error: "بيانات الرحلة غير مكتملة" }, { status: 400 });
  }

  const result = await db
    .prepare(
      `INSERT INTO trips (vehicle_id, company_id, client_name, destination, amount, payment_type, paid_amount, trip_date, trip_time, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      id,
      company_id || null,
      client_name || null,
      destination,
      amount,
      payment_type,
      paid_amount || 0,
      trip_date,
      trip_time,
      notes || null
    );

  const trip = (await db
    .prepare(
      `SELECT t.*, c.name as company_name FROM trips t
       LEFT JOIN companies c ON t.company_id = c.id WHERE t.id = ?`
    )
    .get(result.lastInsertRowid)) as Trip;

  return NextResponse.json(trip, { status: 201 });
}
