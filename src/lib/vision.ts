import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { inferGarmentTagsFromName, type GarmentKind } from "@/lib/outfit-rules";

const VisionTagSchema = z.object({
  name: z.string().min(2).max(60),
  kind: z.enum(["top", "bottom", "outer", "shoes"]),
  warmth: z.number().int().min(0).max(4),
  formality: z.number().int().min(1).max(5),
  waterproof: z.boolean(),
  color: z.string().min(2).max(30),
  material: z.string().min(2).max(30),
});

export interface VisionTagResult {
  name: string;
  kind: GarmentKind;
  warmth: number;
  formality: number;
  waterproof: boolean;
  color: string;
  material: string;
  mode: "vision" | "rule-fallback";
  model: string | null;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
}

let cachedClient: OpenAI | null = null;
function getClient(): OpenAI | null {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return null;
  if (!cachedClient) cachedClient = new OpenAI({ apiKey: key, timeout: 25_000, maxRetries: 1 });
  return cachedClient;
}

export function isOpenAiConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

/**
 * Tags a garment photo ONCE via OpenAI Vision Responses API (`store: false`),
 * only when user enabled `aiDataConsent` and `OPENAI_API_KEY` is configured and within daily cap.
 * Otherwise falls back cleanly to deterministic name-based tagging.
 */
export async function tagGarmentOnce(opts: {
  hintName: string;
  imageDataUrl?: string | null;
  aiDataConsent: boolean;
  dailyLiveUsed: number;
}): Promise<VisionTagResult> {
  const limit = Number.parseInt(process.env.AI_DAILY_LIMIT || "30", 10);
  const client = getClient();
  const canCallLive =
    Boolean(client) &&
    opts.aiDataConsent &&
    Boolean(opts.imageDataUrl) &&
    opts.dailyLiveUsed < (Number.isFinite(limit) ? limit : 30);

  if (!canCallLive || !client || !opts.imageDataUrl) {
    const inferred = inferGarmentTagsFromName(opts.hintName || "Cotton shirt");
    return {
      name: opts.hintName.trim() || "Untitled garment",
      ...inferred,
      mode: "rule-fallback",
      model: null,
      inputTokens: 0,
      outputTokens: 0,
      estimatedCostUsd: 0,
    };
  }

  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

  try {
    const response = await client.responses.parse({
      model,
      store: false,
      temperature: 0.2,
      input: [
        {
          role: "system",
          content:
            "Inspect this single garment photo and return structured closet tags. Do not describe backgrounds, faces, or rooms. warmth: 0 for shoes, 1 light tee/shorts, 2 knit/jeans/chinos/light jacket, 3 heavy parka/down coat. formality: 1 casual tee/shorts/sneakers, 2 jeans/knit, 3 oxford shirt/chinos/boots, 4 blazer/loafers/trousers, 5 black-tie.",
        },
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: opts.hintName ? `User hint: ${opts.hintName}` : "Tag this garment.",
            },
            {
              type: "input_image",
              image_url: opts.imageDataUrl,
              detail: "low",
            },
          ],
        },
      ],
      text: {
        format: zodTextFormat(VisionTagSchema, "garment_tags"),
      },
    });

    const parsed = response.output_parsed;
    if (!parsed) throw new Error("Empty vision output");
    const inTok = response.usage?.input_tokens ?? 0;
    const outTok = response.usage?.output_tokens ?? 0;
    const cost = (inTok * 0.15 + outTok * 0.6) / 1_000_000;

    return {
      ...parsed,
      mode: "vision",
      model,
      inputTokens: inTok,
      outputTokens: outTok,
      estimatedCostUsd: Math.round(cost * 1_000_000) / 1_000_000,
    };
  } catch {
    const inferred = inferGarmentTagsFromName(opts.hintName || "Cotton shirt");
    return {
      name: opts.hintName.trim() || "Untitled garment",
      ...inferred,
      mode: "rule-fallback",
      model: null,
      inputTokens: 0,
      outputTokens: 0,
      estimatedCostUsd: 0,
    };
  }
}
