import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { todayDate } from "@/lib/utils";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const db = await getDb();

  const employee = await db.prepare("SELECT * FROM employees WHERE id = ?").get(id);
  if (!employee) return NextResponse.json({ error: "الموظف غير موجود" }, { status: 404 });

  const today = todayDate();
  await db.prepare("UPDATE employees SET is_frozen = 1 WHERE id = ?").run(id);
  await db.prepare("INSERT INTO employee_freeze_periods (employee_id, frozen_from) VALUES (?, ?)").run(id, today);

  return NextResponse.json({ success: true, frozen_from: today });
}
