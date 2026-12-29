import { NextRequest, NextResponse } from "next/server";
import { LogOutfitSchema } from "@/lib/ai-schemas";
import { getRequiredUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { todayIsoDate } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [logs, closet] = await Promise.all([
    db.outfitLog.findMany({
      where: { userId: user.id },
      orderBy: [{ wornDate: "desc" }, { createdAt: "desc" }],
      take: 40,
    }),
    db.closetItem.findMany({
      where: { userId: user.id },
      select: { id: true, name: true, imagePath: true, isPrivateFile: true, kind: true },
    }),
  ]);

  const itemMap = new Map(
    closet.map((i) => [
      i.id,
      {
        name: i.name,
        kind: i.kind,
        imageUrl: i.isPrivateFile ? `/api/closet/${i.id}/image` : i.imagePath,
      },
    ])
  );

  return NextResponse.json({
    logs: logs.map((l) => ({
      ...l,
      resolvedItems: l.itemIds
        .map((id) => itemMap.get(id))
        .filter(Boolean),
    })),
  });
}

export async function POST(req: NextRequest) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = LogOutfitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid outfit payload" }, { status: 400 });
  }

  const created = await db.outfitLog.create({
    data: {
      userId: user.id,
      wornDate: parsed.data.wornDate ?? todayIsoDate(),
      location: parsed.data.location,
      tempC: parsed.data.tempC,
      raining: parsed.data.raining,
      occasion: parsed.data.occasion,
      itemIds: parsed.data.itemIds,
      itemNames: parsed.data.itemNames,
      requiredWarmth: parsed.data.requiredWarmth,
      achievedWarmth: parsed.data.achievedWarmth,
      targetFormality: parsed.data.targetFormality,
      achievedFormality: parsed.data.achievedFormality,
      warmerShift: parsed.data.warmerShift,
      formalityShift: parsed.data.formalityShift,
      explanation: parsed.data.explanation,
    },
  });

  return NextResponse.json({ log: created }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const existing = await db.outfitLog.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.outfitLog.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
