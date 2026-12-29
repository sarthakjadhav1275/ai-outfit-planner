import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isOpenAiConfigured } from "@/lib/vision";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: "ok",
      db: "connected",
      openaiConfigured: isOpenAiConfigured(),
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ status: "error", db: "disconnected" }, { status: 503 });
  }
}
