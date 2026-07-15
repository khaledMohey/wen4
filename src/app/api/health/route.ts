import { checkDbConnection } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const db = await checkDbConnection();

  return Response.json(
    {
      status: db.ok ? "ok" : "error",
      database: db.message,
      vercel: !!process.env.VERCEL,
      hasTursoUrl: !!process.env.TURSO_DATABASE_URL,
      hasTursoToken: !!process.env.TURSO_AUTH_TOKEN,
    },
    { status: db.ok ? 200 : 503 }
  );
}
