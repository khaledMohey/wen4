import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { Vehicle } from "@/lib/types";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const db = await getDb();
  const vehicle = (await db.prepare("SELECT * FROM vehicles WHERE id = ?").get(id)) as Vehicle | undefined;
  if (!vehicle) return NextResponse.json({ error: "العربية غير موجودة" }, { status: 404 });
  return NextResponse.json(vehicle);
}

export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();
  const db = await getDb();
  const existing = await db.prepare("SELECT * FROM vehicles WHERE id = ?").get(id);
  if (!existing) return NextResponse.json({ error: "العربية غير موجودة" }, { status: 404 });

  await db.prepare(
    "UPDATE vehicles SET name = ?, plate_number = ?, model = ?, notes = ? WHERE id = ?"
  ).run(body.name, body.plate_number, body.model || null, body.notes || null, id);

  const vehicle = (await db.prepare("SELECT * FROM vehicles WHERE id = ?").get(id)) as Vehicle;
  return NextResponse.json(vehicle);
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const db = await getDb();
  await db.prepare("DELETE FROM vehicles WHERE id = ?").run(id);
  return NextResponse.json({ success: true });
}
