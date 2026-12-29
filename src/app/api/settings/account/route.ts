import { NextRequest, NextResponse } from "next/server";
import { DeleteAccountSchema } from "@/lib/ai-schemas";
import { getRequiredUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { deletePrivateGarmentFile } from "@/lib/storage";

export const runtime = "nodejs";

export async function DELETE(req: NextRequest) {
  const user = await getRequiredUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = DeleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Type "DELETE" to confirm' }, { status: 400 });
  }

  const privateItems = await db.closetItem.findMany({
    where: { userId: user.id, isPrivateFile: true },
    select: { imagePath: true },
  });
  for (const item of privateItems) {
    if (item.imagePath) await deletePrivateGarmentFile(item.imagePath);
  }

  await db.user.delete({ where: { id: user.id } });
  return NextResponse.json({ deleted: true });
}
