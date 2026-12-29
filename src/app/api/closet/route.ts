import { NextRequest, NextResponse } from "next/server";
import { ClosetItemCreateSchema } from "@/lib/ai-schemas";
import { getRequiredUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { savePrivateGarmentDataUrl } from "@/lib/storage";
import { safeErrorMessage } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const kind = req.nextUrl.searchParams.get("kind");
  const where: { userId: string; archived: boolean; kind?: "top" | "bottom" | "outer" | "shoes" } = {
    userId: user.id,
    archived: false,
  };
  if (kind && ["top", "bottom", "outer", "shoes"].includes(kind)) {
    where.kind = kind as "top" | "bottom" | "outer" | "shoes";
  }

  const items = await db.closetItem.findMany({
    where,
    orderBy: [{ kind: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({
    items: items.map((i) => ({
      ...i,
      displayImageUrl: i.isPrivateFile ? `/api/closet/${i.id}/image` : i.imagePath,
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

  const parsed = ClosetItemCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    let imagePath: string | null = null;
    let isPrivateFile = false;
    if (parsed.data.imageDataUrl) {
      const saved = await savePrivateGarmentDataUrl(parsed.data.imageDataUrl);
      imagePath = saved.filename;
      isPrivateFile = true;
    }

    const item = await db.closetItem.create({
      data: {
        userId: user.id,
        name: parsed.data.name,
        kind: parsed.data.kind,
        warmth: parsed.data.warmth,
        formality: parsed.data.formality,
        waterproof: parsed.data.waterproof,
        color: parsed.data.color,
        material: parsed.data.material,
        imagePath,
        isPrivateFile,
        tagSource: parsed.data.tagSource,
      },
    });

    return NextResponse.json(
      {
        item: {
          ...item,
          displayImageUrl: item.isPrivateFile
            ? `/api/closet/${item.id}/image`
            : item.imagePath,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to save garment") },
      { status: 500 }
    );
  }
}
