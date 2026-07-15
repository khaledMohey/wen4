import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { todayDate } from "@/lib/utils";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const db = await getDb();
  const today = todayDate();

  const employee = await db.prepare("SELECT * FROM employees WHERE id = ?").get(id);
  if (!employee) return NextResponse.json({ error: "الموظف غير موجود" }, { status: 404 });

  await db.prepare("UPDATE employees SET is_frozen = 0 WHERE id = ?").run(id);
  await db.prepare(
    "UPDATE employee_freeze_periods SET frozen_until = ? WHERE employee_id = ? AND frozen_until IS NULL"
  ).run(today, id);

  return NextResponse.json({ success: true, frozen_until: today });
}
