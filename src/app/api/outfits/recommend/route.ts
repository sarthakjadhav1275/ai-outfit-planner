import { NextRequest, NextResponse } from "next/server";
import { OutfitRecommendSchema } from "@/lib/ai-schemas";
import { getRequiredUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { pickOutfit, type ClosetCandidate } from "@/lib/outfit-rules";
import { yesterdayIsoDate } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = OutfitRecommendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid outfit options" }, { status: 400 });
  }

  const [closetRows, recentLogs] = await Promise.all([
    db.closetItem.findMany({ where: { userId: user.id, archived: false } }),
    db.outfitLog.findMany({
      where: { userId: user.id, wornDate: { gte: yesterdayIsoDate() } },
      select: { itemNames: true, wornDate: true },
    }),
  ]);

  const candidates: ClosetCandidate[] = closetRows.map((i) => ({
    id: i.id,
    name: i.name,
    kind: i.kind,
    warmth: i.warmth,
    formality: i.formality,
    waterproof: i.waterproof,
    color: i.color,
    material: i.material,
    imagePath: i.isPrivateFile ? `/api/closet/${i.id}/image` : i.imagePath,
  }));

  const wornSet = new Set<string>(parsed.data.excludeExtraNames);
  if (parsed.data.avoidRepeats) {
    for (const log of recentLogs) {
      for (const name of log.itemNames) wornSet.add(name);
    }
  }

  const outcome = pickOutfit(candidates, {
    tempC: parsed.data.tempC,
    raining: parsed.data.raining,
    occasion: parsed.data.occasion,
    wornNames: wornSet,
    warmerShift: parsed.data.warmerShift,
    formalityShift: parsed.data.formalityShift,
  });

  return NextResponse.json({
    ...outcome,
    excludedWornNames: Array.from(wornSet),
    closetSize: candidates.length,
  });
}
