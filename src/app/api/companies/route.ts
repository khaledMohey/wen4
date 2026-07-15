import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { Company } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  const db = await getDb();
  const companies = (await db
    .prepare(
      `SELECT c.*,
        COALESCE((
          SELECT SUM(
            CASE
              WHEN t.payment_type = 'credit' THEN t.amount
              WHEN t.payment_type = 'partial' THEN t.amount - t.paid_amount
              ELSE 0
            END
          ) FROM trips t WHERE t.company_id = c.id
        ), 0) as total_debt,
        COALESCE((
          SELECT SUM(cp.amount) FROM company_payments cp WHERE cp.company_id = c.id
        ), 0) as total_paid
       FROM companies c
       ORDER BY c.name`
    )
    .all()) as (Company & { total_debt: number; total_paid: number })[];

  const result = companies.map((c) => ({
    ...c,
    balance: c.total_debt - c.total_paid,
  }));

  return NextResponse.json(result);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, phone, address, notes } = body;

  if (!name) return NextResponse.json({ error: "اسم الشركة مطلوب" }, { status: 400 });

  const db = await getDb();
  const result = await db
    .prepare("INSERT INTO companies (name, phone, address, notes) VALUES (?, ?, ?, ?)")
    .run(name, phone || null, address || null, notes || null);

  const company = (await db.prepare("SELECT * FROM companies WHERE id = ?").get(result.lastInsertRowid)) as Company;
  return NextResponse.json(company, { status: 201 });
}
