/**
 * Lab 5 — Deterministic AI Outfit Planner Rules
 * Exact TypeScript port of `outfit_lab.py` from 5 AI Projects Roadmap.
 * Rules remain visible and verifiable independent of any LLM or Vision model.
 */

export type GarmentKind = "top" | "bottom" | "outer" | "shoes";
export type Occasion = "casual" | "work" | "formal";

export interface ClosetCandidate {
  id: string;
  name: string;
  kind: GarmentKind;
  warmth: number; // 0..4
  formality: number; // 1..5
  waterproof: boolean;
  color?: string;
  material?: string;
  imagePath?: string | null;
}

export interface OutfitPickResult {
  items: ClosetCandidate[];
  itemNames: string[];
  warmth: number;
  requiredWarmth: number;
  baseWarmth: number;
  warmerShift: number;
  formality: number;
  targetFormality: number;
  formalitySpread: number;
  raining: boolean;
  hasWaterproofProtection: boolean;
  excludedWornNames: string[];
  explanation: string;
}

export interface PickOutfitOptions {
  tempC: number;
  raining: boolean;
  occasion: Occasion;
  wornNames?: Iterable<string>;
  warmerShift?: number;
  formalityShift?: number;
}

export interface PickOutcome {
  outfit: OutfitPickResult | null;
  reasonIfNone: string | null;
  requiredWarmth: number;
  targetFormality: number;
}

export const OCCASION_TARGET_FORMALITY: Record<Occasion, number> = {
  casual: 2.0,
  work: 3.5,
  formal: 4.5,
};

/** Exact Lab 5 temperature → warmth target mapping */
export function requiredWarmth(tempC: number): number {
  if (tempC >= 25) return 2;
  if (tempC >= 18) return 3;
  if (tempC >= 10) return 5;
  return 7;
}

/**
 * Exact Lab 5 deterministic outfit selector:
 * - Cartesian product of top × bottom × (outer | null) × shoes
 * - Excludes any item name in `wornNames` (no repeats!)
 * - Rejects formality clashes where `max(f) - min(f) > 2` (e.g., no loafers with shorts)
 * - If `raining`, requires at least one waterproof `outer` OR waterproof `shoes`
 * - Minimizes `(abs(warmth - need), abs(avgFormality - goal), sorted item names)`
 * - Returns `outfit: null` honestly when no combination satisfies the constraints
 */
export function pickOutfit(
  closet: ClosetCandidate[],
  opts: PickOutfitOptions
): PickOutcome {
  const warmerShift = opts.warmerShift ?? 0;
  const formalityShift = opts.formalityShift ?? 0;
  const baseWarmth = requiredWarmth(opts.tempC);
  const need = baseWarmth + warmerShift;
  const goal = OCCASION_TARGET_FORMALITY[opts.occasion] + formalityShift;

  const wornSet = new Set(
    Array.from(opts.wornNames ?? []).map((n) => n.trim().toLowerCase())
  );

  const pool = (kind: GarmentKind) =>
    closet.filter(
      (i) => i.kind === kind && !wornSet.has(i.name.trim().toLowerCase())
    );

  const tops = pool("top");
  const bottoms = pool("bottom");
  const outers: Array<ClosetCandidate | null> = [...pool("outer"), null];
  const shoes = pool("shoes");

  if (tops.length === 0 || bottoms.length === 0 || shoes.length === 0) {
    return {
      outfit: null,
      reasonIfNone:
        "Not enough unworn items across top, bottom, and shoes. Clear the no-repeat filter or add another piece to your closet.",
      requiredWarmth: need,
      targetFormality: goal,
    };
  }

  let bestKey: [number, number, string] | null = null;
  let bestItems: ClosetCandidate[] | null = null;
  let bestWarmth = 0;
  let sawNonRainValid = false;

  for (const top of tops) {
    for (const bottom of bottoms) {
      for (const outer of outers) {
        for (const shoe of shoes) {
          const items: ClosetCandidate[] = outer
            ? [top, bottom, outer, shoe]
            : [top, bottom, shoe];

          const fs = items.map((x) => x.formality);
          const spread = Math.max(...fs) - Math.min(...fs);
          if (spread > 2) continue;

          sawNonRainValid = true;

          const hasWp =
            Boolean(outer?.waterproof) || Boolean(shoe.waterproof);
          if (opts.raining && !hasWp) continue;

          const warmth = items.reduce((sum, x) => sum + x.warmth, 0);
          const avgF = fs.reduce((a, b) => a + b, 0) / fs.length;
          const namesKey = items.map((x) => x.name).join("|");
          const key: [number, number, string] = [
            Math.abs(warmth - need),
            Math.abs(avgF - goal),
            namesKey,
          ];

          const isBetter =
            bestKey === null ||
            key[0] < bestKey[0] ||
            (key[0] === bestKey[0] && key[1] < bestKey[1]) ||
            (key[0] === bestKey[0] &&
              key[1] === bestKey[1] &&
              key[2].localeCompare(bestKey[2]) < 0);

          if (isBetter) {
            bestKey = key;
            bestItems = items;
            bestWarmth = warmth;
          }
        }
      }
    }
  }

  if (!bestItems) {
    const reason =
      opts.raining && sawNonRainValid
        ? "No waterproof outerwear or waterproof shoes are available in your unworn closet for rainy weather."
        : "Every remaining combination breaks the formality-clash rule (max − min formality must stay ≤ 2).";
    return {
      outfit: null,
      reasonIfNone: reason,
      requiredWarmth: need,
      targetFormality: goal,
    };
  }

  const fs = bestItems.map((x) => x.formality);
  const avgFormality =
    Math.round((fs.reduce((a, b) => a + b, 0) / fs.length) * 100) / 100;
  const spread = Math.max(...fs) - Math.min(...fs);
  const hasWaterproofProtection = bestItems.some(
    (x) => (x.kind === "outer" || x.kind === "shoes") && x.waterproof
  );

  const rainNote = opts.raining
    ? "Rain rule satisfied with waterproof protection."
    : "Dry conditions — waterproof piece optional.";
  const repeatNote =
    wornSet.size > 0
      ? `Excluded ${wornSet.size} recently worn piece${wornSet.size === 1 ? "" : "s"}.`
      : "No repeat exclusions active.";

  return {
    outfit: {
      items: bestItems,
      itemNames: bestItems.map((i) => i.name),
      warmth: bestWarmth,
      requiredWarmth: need,
      baseWarmth,
      warmerShift,
      formality: avgFormality,
      targetFormality: Math.round(goal * 100) / 100,
      formalitySpread: spread,
      raining: opts.raining,
      hasWaterproofProtection,
      excludedWornNames: Array.from(opts.wornNames ?? []),
      explanation: `Warmth ${bestWarmth} vs target ${need} (${opts.tempC}°C${warmerShift ? `, shift ${warmerShift > 0 ? `+${warmerShift}` : warmerShift}` : ""}), formality ${avgFormality.toFixed(2)} (spread ${spread} ≤ 2). ${rainNote} ${repeatNote}`,
    },
    reasonIfNone: null,
    requiredWarmth: need,
    targetFormality: goal,
  };
}

/** Deterministic keyword fallback tagger when Vision is off or unconsented */
export function inferGarmentTagsFromName(inputName: string): {
  kind: GarmentKind;
  warmth: number;
  formality: number;
  waterproof: boolean;
  color: string;
  material: string;
} {
  const t = inputName.toLowerCase();
  let kind: GarmentKind = "top";
  if (/shoe|sneaker|boot|loafer|heel|flat|sandal|trainer|derby|oxford shoe/.test(t)) {
    kind = "shoes";
  } else if (/jacket|coat|parka|blazer|trench|cardigan|windbreaker|rain|shell|overcoat/.test(t)) {
    kind = "outer";
  } else if (/pant|jean|chino|short|trouser|skirt|slack|jogger|legging/.test(t)) {
    kind = "bottom";
  }

  let warmth = kind === "shoes" ? 0 : kind === "outer" ? 2 : kind === "bottom" ? 2 : 1;
  if (/parka|puffer|down|heavy coat|overcoat|wool coat/.test(t)) warmth = 3;
  if (/sweater|knit|fleece|hoodie|merino|cashmere/.test(t)) warmth = 2;
  if (/short|tank|linen|tee|t-shirt|camisole/.test(t)) warmth = 1;
  if (kind === "shoes") warmth = 0;

  let formality = 2;
  if (/blazer|suit|loafer|dress shirt|trouser|silk|trench|heel|derby/.test(t)) formality = 4;
  else if (/shirt|chino|oxford|slack|knit|boot/.test(t) && !/t-shirt|tee|rain/.test(t)) formality = 3;
  else if (/tee|t-shirt|short|sneaker|hoodie|jogger/.test(t)) formality = 1;

  const waterproof = /rain|waterproof|gore|shell|boot|trench|parka|rubber|chelsea/.test(t);

  const colorMap: Array<[RegExp, string]> = [
    [/black|onyx|ebony/, "Black"],
    [/white|ivory|cream|ecru/, "White"],
    [/beige|oatmeal|sand|khaki|stone|camel/, "Beige"],
    [/navy|blue|indigo|slate|denim/, "Blue"],
    [/olive|green|sage|forest/, "Olive"],
    [/brown|espresso|chocolate|tan/, "Brown"],
    [/grey|gray|charcoal/, "Charcoal"],
    [/burgundy|wine|oxblood|red/, "Burgundy"],
  ];
  const color = colorMap.find(([re]) => re.test(t))?.[1] ?? "Neutral";

  const matMap: Array<[RegExp, string]> = [
    [/wool|merino|cashmere/, "Wool"],
    [/denim|jean/, "Denim"],
    [/leather|suede|calfskin/, "Leather"],
    [/nylon|gore|shell|technical|rain/, "Technical Nylon"],
    [/linen/, "Linen"],
    [/silk|satin/, "Silk"],
  ];
  const material = matMap.find(([re]) => re.test(t))?.[1] ?? "Cotton";

  return { kind, warmth, formality, waterproof, color, material };
}
