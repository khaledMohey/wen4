import type { EmployeeFreezePeriod } from "./types";

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("ar-EG", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("ar-EG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(date));
}

export function todayDate(): string {
  return new Date().toISOString().split("T")[0];
}

export function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function parseDate(d: string): Date {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(y, m - 1, day);
}

export function isDateInRange(date: string, from: string, to: string): boolean {
  return date >= from && date <= to;
}

export function daysInMonth(month: number, year: number): number {
  return new Date(year, month, 0).getDate();
}

export function isDateFrozen(
  dateStr: string,
  periods: EmployeeFreezePeriod[]
): boolean {
  const date = parseDate(dateStr);
  for (const period of periods) {
    const from = parseDate(period.frozen_from);
    const until = period.frozen_until
      ? parseDate(period.frozen_until)
      : new Date(9999, 11, 31);
    if (date >= from && date <= until) return true;
  }
  return false;
}

export function calculateWorkDays(
  startDate: string,
  month: number,
  year: number,
  freezePeriods: EmployeeFreezePeriod[]
): number {
  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 0);
  const empStart = parseDate(startDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let from = empStart > monthStart ? empStart : monthStart;
  let to = monthEnd > today ? today : monthEnd;

  if (from > to) return 0;

  let days = 0;
  const current = new Date(from);
  while (current <= to) {
    const dateStr = current.toISOString().split("T")[0];
    if (!isDateFrozen(dateStr, freezePeriods)) {
      days++;
    }
    current.setDate(current.getDate() + 1);
  }
  return days;
}

export const EXPENSE_CATEGORIES = [
  "وقود",
  "زيت",
  "إطارات",
  "غسيل",
  "رسوم طرق",
  "أخرى",
];

export const PAYMENT_TYPE_LABELS: Record<string, string> = {
  cash: "كاش",
  credit: "آجل",
  partial: "جزئي",
};

export const COST_TYPE_LABELS: Record<string, string> = {
  rent: "إيجار",
  maintenance: "صيانة",
  monthly_expense: "مصروف شهري",
};

export const MONTHS_AR = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];
