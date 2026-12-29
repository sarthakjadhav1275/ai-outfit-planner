import { NextRequest, NextResponse } from "next/server";
import { ClosetItemUpdateSchema } from "@/lib/ai-schemas";
import { getRequiredUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { deletePrivateGarmentFile } from "@/lib/storage";

export const runtime = "nodejs";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;

  const existing = await db.closetItem.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = ClosetItemUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const updated = await db.closetItem.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json({
    item: {
      ...updated,
      displayImageUrl: updated.isPrivateFile
        ? `/api/closet/${updated.id}/image`
        : updated.imagePath,
    },
  });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;

  const existing = await db.closetItem.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (existing.isPrivateFile && existing.imagePath) {
    await deletePrivateGarmentFile(existing.imagePath);
  }
  await db.closetItem.delete({ where: { id } });

  return NextResponse.json({ deleted: true });
}
