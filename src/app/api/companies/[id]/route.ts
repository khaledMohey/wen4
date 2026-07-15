import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { Company, Trip, CompanyPayment } from "@/lib/types";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const db = await getDb();

  const company = (await db.prepare("SELECT * FROM companies WHERE id = ?").get(id)) as Company | undefined;
  if (!company) return NextResponse.json({ error: "الشركة غير موجودة" }, { status: 404 });

  const trips = (await db
    .prepare(
      `SELECT t.*, v.name as vehicle_name FROM trips t
       JOIN vehicles v ON t.vehicle_id = v.id
       WHERE t.company_id = ?
       ORDER BY t.trip_date DESC`
    )
    .all(id)) as Trip[];

  const payments = (await db
    .prepare("SELECT * FROM company_payments WHERE company_id = ? ORDER BY payment_date DESC")
    .all(id)) as CompanyPayment[];

  const totalDebt = trips.reduce((sum, t) => {
    if (t.payment_type === "credit") return sum + t.amount;
    if (t.payment_type === "partial") return sum + (t.amount - t.paid_amount);
    return sum;
  }, 0);

  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);

  return NextResponse.json({
    company,
    trips,
    payments,
    totalDebt,
    totalPaid,
    balance: totalDebt - totalPaid,
  });
}

export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();
  const db = await getDb();

  await db.prepare("UPDATE companies SET name = ?, phone = ?, address = ?, notes = ? WHERE id = ?").run(
    body.name,
    body.phone || null,
    body.address || null,
    body.notes || null,
    id
  );

  const company = (await db.prepare("SELECT * FROM companies WHERE id = ?").get(id)) as Company;
  return NextResponse.json(company);
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const db = await getDb();
  await db.prepare("DELETE FROM companies WHERE id = ?").run(id);
  return NextResponse.json({ success: true });
}
