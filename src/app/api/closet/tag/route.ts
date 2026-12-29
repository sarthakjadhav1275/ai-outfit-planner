import { NextRequest, NextResponse } from "next/server";
import { TagPhotoSchema } from "@/lib/ai-schemas";
import { getRequiredUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { tagGarmentOnce } from "@/lib/vision";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = TagPhotoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const [dbUser, dailyLiveUsed] = await Promise.all([
    db.user.findUnique({ where: { id: user.id }, select: { aiDataConsent: true } }),
    db.aiTagUsage.count({
      where: { userId: user.id, mode: "vision", createdAt: { gte: startOfDay } },
    }),
  ]);

  const result = await tagGarmentOnce({
    hintName: parsed.data.hintName,
    imageDataUrl: parsed.data.imageDataUrl,
    aiDataConsent: Boolean(dbUser?.aiDataConsent),
    dailyLiveUsed,
  });

  await db.aiTagUsage.create({
    data: {
      userId: user.id,
      mode: result.mode,
      model: result.model,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      estimatedCostUsd: result.estimatedCostUsd,
    },
  });

  return NextResponse.json({ tags: result });
}
