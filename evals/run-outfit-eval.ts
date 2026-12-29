import fs from "node:fs";
import path from "node:path";
import {
  inferGarmentTagsFromName,
  pickOutfit,
  requiredWarmth,
  type ClosetCandidate,
  type Occasion,
} from "../src/lib/outfit-rules";

const CLOSET: ClosetCandidate[] = [
  { id: "1", name: "tee", kind: "top", warmth: 1, formality: 1, waterproof: false },
  { id: "2", name: "shirt", kind: "top", warmth: 1, formality: 3, waterproof: false },
  { id: "3", name: "sweater", kind: "top", warmth: 2, formality: 2, waterproof: false },
  { id: "4", name: "shorts", kind: "bottom", warmth: 1, formality: 1, waterproof: false },
  { id: "5", name: "jeans", kind: "bottom", warmth: 2, formality: 2, waterproof: false },
  { id: "6", name: "chinos", kind: "bottom", warmth: 2, formality: 3, waterproof: false },
  { id: "7", name: "rain_jacket", kind: "outer", warmth: 2, formality: 2, waterproof: true },
  { id: "8", name: "blazer", kind: "outer", warmth: 2, formality: 4, waterproof: false },
  { id: "9", name: "parka", kind: "outer", warmth: 3, formality: 2, waterproof: false },
  { id: "10", name: "sneakers", kind: "shoes", warmth: 0, formality: 1, waterproof: false },
  { id: "11", name: "boots", kind: "shoes", warmth: 0, formality: 2, waterproof: true },
  { id: "12", name: "loafers", kind: "shoes", warmth: 0, formality: 4, waterproof: false },
];

type EvalCase = Record<string, unknown>;
const cases = JSON.parse(
  fs.readFileSync(path.resolve("evals/outfit-eval.json"), "utf8")
) as EvalCase[];

let passed = 0;
for (const c of cases) {
  let ok = false;
  switch (c.type) {
    case "warmth":
      ok = requiredWarmth(Number(c.tempC)) === c.expectedWarmth;
      break;
    case "pick": {
      const res = pickOutfit(CLOSET, {
        tempC: Number(c.tempC),
        raining: Boolean(c.raining),
        occasion: c.occasion as Occasion,
      });
      const o = res.outfit;
      ok =
        Boolean(o) &&
        (!c.maxSpread || o!.formalitySpread <= Number(c.maxSpread)) &&
        (!c.requireWaterproof || o!.hasWaterproofProtection) &&
        (!c.minWarmth || o!.warmth >= Number(c.minWarmth)) &&
        (!c.minFormality || o!.formality >= Number(c.minFormality));
      break;
    }
    case "impossible_rain": {
      const dry = CLOSET.filter((i) => !i.waterproof);
      const res = pickOutfit(dry, {
        tempC: Number(c.tempC),
        raining: true,
        occasion: c.occasion as Occasion,
      });
      ok = res.outfit === null && Boolean(res.reasonIfNone);
      break;
    }
    case "no_repeat": {
      const base = pickOutfit(CLOSET, {
        tempC: Number(c.tempC),
        raining: Boolean(c.raining),
        occasion: c.occasion as Occasion,
      });
      const again = pickOutfit(CLOSET, {
        tempC: Number(c.tempC),
        raining: Boolean(c.raining),
        occasion: c.occasion as Occasion,
        wornNames: base.outfit!.itemNames,
      });
      ok =
        Boolean(again.outfit) &&
        again.outfit!.itemNames.every((n) => !base.outfit!.itemNames.includes(n));
      break;
    }
    case "warmer": {
      const base = pickOutfit(CLOSET, {
        tempC: Number(c.tempC),
        raining: false,
        occasion: c.occasion as Occasion,
      });
      const shifted = pickOutfit(CLOSET, {
        tempC: Number(c.tempC),
        raining: false,
        occasion: c.occasion as Occasion,
        warmerShift: Number(c.warmerShift),
      });
      ok = Boolean(shifted.outfit) && shifted.outfit!.warmth > base.outfit!.warmth;
      break;
    }
    case "professional": {
      const base = pickOutfit(CLOSET, {
        tempC: Number(c.tempC),
        raining: false,
        occasion: c.occasion as Occasion,
      });
      const shifted = pickOutfit(CLOSET, {
        tempC: Number(c.tempC),
        raining: false,
        occasion: c.occasion as Occasion,
        formalityShift: Number(c.formalityShift),
      });
      ok = Boolean(shifted.outfit) && shifted.outfit!.formality > base.outfit!.formality;
      break;
    }
    case "tag": {
      const res = inferGarmentTagsFromName(String(c.name));
      ok =
        res.kind === c.expectedKind &&
        res.waterproof === Boolean(c.expectedWaterproof);
      break;
    }
  }
  if (ok) passed += 1;
  else console.error("FAILED:", c.id);
}

const pct = ((passed / cases.length) * 100).toFixed(1);
console.log("Outfit Planner Lab 5 Eval Summary");
console.log("---------------------------------");
console.log(`Total cases : ${cases.length}`);
console.log(`Passed      : ${passed}/${cases.length} (${pct}%)`);
console.log("Threshold   : 90%");
if (passed / cases.length < 0.9) process.exit(1);
console.log(`Eval PASSED (${pct}% >= 90%).`);
