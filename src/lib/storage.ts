import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const UPLOAD_ROOT = path.resolve(process.cwd(), ".private-uploads", "closet");
const MAX_BYTES = Number.parseInt(process.env.MAX_PHOTO_BYTES || "4194304", 10);

function detectImageExt(buf: Buffer): "jpg" | "png" | "webp" | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "jpg";
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "png";
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

export async function savePrivateGarmentDataUrl(dataUrl: string): Promise<{
  filename: string;
  mime: string;
}> {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl
  );
  if (!match) {
    throw new Error("Only JPEG, PNG, or WebP images are allowed");
  }
  const buf = Buffer.from(match[2], "base64");
  if (buf.length === 0 || buf.length > MAX_BYTES) {
    throw new Error("Image exceeds maximum allowed size (4 MB)");
  }
  const ext = detectImageExt(buf);
  if (!ext) {
    throw new Error("File signature does not match a valid image");
  }

  await fs.mkdir(UPLOAD_ROOT, { recursive: true });
  const filename = `${crypto.randomUUID()}.${ext}`;
  const fullPath = resolveSafeUploadPath(filename);
  await fs.writeFile(fullPath, buf);

  const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  return { filename, mime };
}

export function resolveSafeUploadPath(filename: string): string {
  const clean = path.basename(filename);
  const resolved = path.resolve(UPLOAD_ROOT, clean);
  if (!resolved.startsWith(UPLOAD_ROOT + path.sep)) {
    throw new Error("Invalid file path");
  }
  return resolved;
}

export async function deletePrivateGarmentFile(filename: string): Promise<void> {
  try {
    await fs.unlink(resolveSafeUploadPath(filename));
  } catch {
    // Missing file is safe to ignore on delete
  }
}
