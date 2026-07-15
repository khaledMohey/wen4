import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { Vehicle } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  const db = await getDb();
  const vehicles = (await db.prepare("SELECT * FROM vehicles ORDER BY created_at DESC").all()) as Vehicle[];
  return NextResponse.json(vehicles);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, plate_number, model, notes } = body;

  if (!name || !plate_number) {
    return NextResponse.json({ error: "الاسم ورقم اللوحة مطلوبان" }, { status: 400 });
  }

  try {
    const db = await getDb();
    const result = await db
      .prepare("INSERT INTO vehicles (name, plate_number, model, notes) VALUES (?, ?, ?, ?)")
      .run(name, plate_number, model || null, notes || null);

    const vehicle = (await db.prepare("SELECT * FROM vehicles WHERE id = ?").get(result.lastInsertRowid)) as Vehicle;
    return NextResponse.json(vehicle, { status: 201 });
  } catch {
    return NextResponse.json({ error: "رقم اللوحة موجود مسبقاً" }, { status: 409 });
  }
}
