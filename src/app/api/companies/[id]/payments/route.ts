import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { CompanyPayment } from "@/lib/types";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();
  const { amount, payment_date, trip_id, notes } = body;

  if (!amount || !payment_date) {
    return NextResponse.json({ error: "المبلغ والتاريخ مطلوبان" }, { status: 400 });
  }

  const db = await getDb();
  const company = await db.prepare("SELECT id FROM companies WHERE id = ?").get(id);
  if (!company) return NextResponse.json({ error: "الشركة غير موجودة" }, { status: 404 });

  const result = await db
    .prepare(
      "INSERT INTO company_payments (company_id, trip_id, amount, payment_date, notes) VALUES (?, ?, ?, ?, ?)"
    )
    .run(id, trip_id || null, amount, payment_date, notes || null);

  const payment = (await db.prepare("SELECT * FROM company_payments WHERE id = ?").get(result.lastInsertRowid)) as CompanyPayment;
  return NextResponse.json(payment, { status: 201 });
}
