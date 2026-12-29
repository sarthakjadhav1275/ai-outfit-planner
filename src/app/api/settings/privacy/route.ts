import { NextRequest, NextResponse } from "next/server";
import { PrivacyUpdateSchema } from "@/lib/ai-schemas";
import { getRequiredUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isOpenAiConfigured } from "@/lib/vision";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const [dbUser, itemsCount, logsCount, cacheCount, todayLive, spendAgg] =
    await Promise.all([
      db.user.findUnique({
        where: { id: user.id },
        select: { name: true, email: true, aiDataConsent: true, createdAt: true },
      }),
      db.closetItem.count({ where: { userId: user.id, archived: false } }),
      db.outfitLog.count({ where: { userId: user.id } }),
      db.weatherCache.count(),
      db.aiTagUsage.count({
        where: { userId: user.id, mode: "vision", createdAt: { gte: startOfDay } },
      }),
      db.aiTagUsage.aggregate({
        where: { userId: user.id, mode: "vision" },
        _sum: { estimatedCostUsd: true },
      }),
    ]);

  const limit = Number.parseInt(process.env.AI_DAILY_LIMIT || "30", 10);

  return NextResponse.json({
    user: dbUser,
    counts: { closetItems: itemsCount, outfitsLogged: logsCount, cachedWeatherHours: cacheCount },
    integrations: {
      openaiConfigured: isOpenAiConfigured(),
      weatherProvider: "Open-Meteo (free non-commercial, hourly cache)",
    },
    quota: {
      dailyLiveUsed: todayLive,
      dailyLimit: Number.isFinite(limit) ? limit : 30,
      totalCostUsd: spendAgg._sum.estimatedCostUsd ?? 0,
    },
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = PrivacyUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const updated = await db.user.update({
    where: { id: user.id },
    data: { aiDataConsent: parsed.data.aiDataConsent },
    select: { aiDataConsent: true },
  });

  return NextResponse.json(updated);
}
