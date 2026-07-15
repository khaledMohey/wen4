import { NextResponse } from "next/server";

export function apiError(error: unknown, fallback = "حدث خطأ في الخادم") {
  console.error("[API Error]", error);

  const message = error instanceof Error ? error.message : fallback;
  const isConfigError =
    message.includes("TURSO") ||
    message.includes("قاعدة البيانات") ||
    message.includes("Environment");

  return NextResponse.json(
    { error: message },
    { status: isConfigError ? 503 : 500 }
  );
}

export async function apiJson<T>(fn: () => Promise<T>, status = 200) {
  try {
    const data = await fn();
    return NextResponse.json(data, { status });
  } catch (error) {
    return apiError(error);
  }
}
