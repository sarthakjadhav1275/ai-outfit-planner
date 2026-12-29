import fs from "node:fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { getRequiredUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { resolveSafeUploadPath } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;

  const item = await db.closetItem.findFirst({
    where: { id, userId: user.id },
    select: { imagePath: true, isPrivateFile: true },
  });
  if (!item || !item.isPrivateFile || !item.imagePath) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const filePath = resolveSafeUploadPath(item.imagePath);
    const data = await fs.readFile(filePath);
    const mime = item.imagePath.endsWith(".png")
      ? "image/png"
      : item.imagePath.endsWith(".webp")
        ? "image/webp"
        : "image/jpeg";

    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image missing" }, { status: 404 });
  }
}
