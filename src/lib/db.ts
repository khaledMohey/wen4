import { createClient as createWebClient, type Client } from "@libsql/client/web";
import { createClient as createLocalClient } from "@libsql/client";
import path from "path";
import fs from "fs";

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS vehicles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    plate_number TEXT NOT NULL UNIQUE,
    model TEXT,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  )`,
  `CREATE TABLE IF NOT EXISTS companies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    address TEXT,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  )`,
  `CREATE TABLE IF NOT EXISTS trips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vehicle_id INTEGER NOT NULL,
    company_id INTEGER,
    client_name TEXT,
    destination TEXT NOT NULL,
    amount REAL NOT NULL,
    payment_type TEXT NOT NULL CHECK(payment_type IN ('cash', 'credit', 'partial')),
    paid_amount REAL DEFAULT 0,
    trip_date TEXT NOT NULL,
    trip_time TEXT NOT NULL,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
    FOREIGN KEY (company_id) REFERENCES companies(id)
  )`,
  `CREATE TABLE IF NOT EXISTS vehicle_expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vehicle_id INTEGER NOT NULL,
    category TEXT NOT NULL,
    amount REAL NOT NULL,
    description TEXT,
    expense_date TEXT NOT NULL,
    expense_time TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS monthly_costs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vehicle_id INTEGER NOT NULL,
    cost_type TEXT NOT NULL CHECK(cost_type IN ('rent', 'maintenance', 'monthly_expense')),
    amount REAL NOT NULL,
    description TEXT,
    cost_date TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS maintenance_schedules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vehicle_id INTEGER NOT NULL,
    scheduled_date TEXT NOT NULL,
    description TEXT,
    is_completed INTEGER DEFAULT 0,
    completed_date TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS company_payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_id INTEGER NOT NULL,
    trip_id INTEGER,
    amount REAL NOT NULL,
    payment_date TEXT NOT NULL,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (trip_id) REFERENCES trips(id)
  )`,
  `CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    salary REAL DEFAULT 0,
    start_date TEXT NOT NULL,
    is_frozen INTEGER DEFAULT 0,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  )`,
  `CREATE TABLE IF NOT EXISTS employee_freeze_periods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    frozen_from TEXT NOT NULL,
    frozen_until TEXT,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS employee_deductions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    reason TEXT,
    deduction_date TEXT NOT NULL,
    month INTEGER NOT NULL,
    year INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
  )`,
];

let client: Client | null = null;
let schemaReady: Promise<void> | null = null;

function toHttpUrl(url: string): string {
  if (url.startsWith("libsql://")) {
    return url.replace("libsql://", "https://");
  }
  return url;
}

function getRemoteConfig(): { url: string; authToken: string } {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();

  if (!url) {
    throw new Error(
      process.env.VERCEL
        ? "قاعدة البيانات غير مهيأة: أضف TURSO_DATABASE_URL و TURSO_AUTH_TOKEN في إعدادات Vercel ثم أعد النشر."
        : "قاعدة البيانات غير مهيأة: أضف TURSO_DATABASE_URL و TURSO_AUTH_TOKEN في ملف .env.local"
    );
  }

  if (!authToken) {
    throw new Error(
      "TURSO_AUTH_TOKEN مفقود. أنشئ Token من لوحة Turso وأضفه في Environment Variables."
    );
  }

  return { url: toHttpUrl(url), authToken };
}

function getLocalUrl(): string {
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return `file:${path.join(dataDir, "erp.db")}`;
}

function getClient(): Client {
  if (!client) {
    const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();

    if (tursoUrl || process.env.VERCEL) {
      const { url, authToken } = getRemoteConfig();
      client = createWebClient({ url, authToken });
    } else {
      client = createLocalClient({ url: getLocalUrl() });
    }
  }
  return client;
}

async function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const db = getClient();
      for (const sql of SCHEMA_STATEMENTS) {
        await db.execute(sql);
      }
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  await schemaReady;
}

function rowToRecord(row: Record<string, unknown>): Record<string, unknown> {
  const record: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    if (typeof value === "bigint") {
      record[key] = Number(value);
    } else {
      record[key] = value;
    }
  }
  return record;
}

class PreparedStatement {
  constructor(
    private readonly db: Client,
    private readonly sql: string
  ) {}

  async all<T = Record<string, unknown>>(...args: import("@libsql/client").InValue[]): Promise<T[]> {
    await ensureSchema();
    const result = await this.db.execute({ sql: this.sql, args });
    return result.rows.map((row) => rowToRecord(row as Record<string, unknown>)) as T[];
  }

  async get<T = Record<string, unknown>>(...args: import("@libsql/client").InValue[]): Promise<T | undefined> {
    const rows = await this.all<T>(...args);
    return rows[0];
  }

  async run(...args: import("@libsql/client").InValue[]): Promise<{ lastInsertRowid: number }> {
    await ensureSchema();
    const result = await this.db.execute({ sql: this.sql, args });
    return { lastInsertRowid: Number(result.lastInsertRowid ?? 0) };
  }
}

export class Database {
  prepare(sql: string): PreparedStatement {
    return new PreparedStatement(getClient(), sql);
  }
}

let dbInstance: Database | null = null;

export async function getDb(): Promise<Database> {
  await ensureSchema();
  if (!dbInstance) {
    dbInstance = new Database();
  }
  return dbInstance;
}

export async function checkDbConnection(): Promise<{ ok: boolean; message: string }> {
  try {
    const db = await getDb();
    await db.prepare("SELECT 1 as ok").get();
    return { ok: true, message: "قاعدة البيانات متصلة" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "فشل الاتصال بقاعدة البيانات";
    return { ok: false, message };
  }
}
