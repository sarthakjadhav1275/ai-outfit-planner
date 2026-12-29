const REDACTED_KEYS = new Set([
  "password",
  "passwordHash",
  "imageDataUrl",
  "photo",
  "authorization",
  "cookie",
  "secret",
]);

export function logEvent(
  level: "info" | "warn" | "error",
  event: string,
  meta?: Record<string, unknown>
) {
  const safeMeta: Record<string, unknown> = {};
  if (meta) {
    for (const [k, v] of Object.entries(meta)) {
      safeMeta[k] = REDACTED_KEYS.has(k) ? "[REDACTED]" : v;
    }
  }
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    ...safeMeta,
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}
