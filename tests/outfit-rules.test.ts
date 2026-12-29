import { describe, expect, it } from "vitest";
import {
  inferGarmentTagsFromName,
  pickOutfit,
  requiredWarmth,
  type ClosetCandidate,
} from "@/lib/outfit-rules";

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

describe("Lab 5 — Outfit Planner deterministic rules", () => {
  it("maps temperatures to exact Lab 5 warmth targets", () => {
    expect([30, 25, 24, 18, 17, 10, 9].map(requiredWarmth)).toEqual([
      2, 2, 3, 3, 5, 5, 7,
    ]);
  });

  it("picks a balanced outfit near target warmth with spread <= 2", () => {
    const res = pickOutfit(CLOSET, { tempC: 20, raining: false, occasion: "casual" });
    expect(res.outfit).not.toBeNull();
    expect(Math.abs(res.outfit!.warmth - 3)).toBeLessThanOrEqual(1);
    expect(res.outfit!.formalitySpread).toBeLessThanOrEqual(2);
  });

  it("enforces waterproof protection on rainy days", () => {
    const wet = pickOutfit(CLOSET, { tempC: 20, raining: true, occasion: "casual" });
    expect(wet.outfit).not.toBeNull();
    expect(
      wet.outfit!.itemNames.some((n) => n === "rain_jacket" || n === "boots")
    ).toBe(true);
    expect(wet.outfit!.hasWaterproofProtection).toBe(true);
  });

  it("returns null honestly instead of guessing when rain has no waterproof pieces", () => {
    const dryCloset = CLOSET.filter((i) => !i.waterproof);
    const wet = pickOutfit(dryCloset, { tempC: 20, raining: true, occasion: "casual" });
    expect(wet.outfit).toBeNull();
    expect(wet.reasonIfNone).toMatch(/waterproof/i);
  });

  it("excludes worn pieces from yesterday (no repeats)", () => {
    const base = pickOutfit(CLOSET, { tempC: 20, raining: false, occasion: "casual" });
    const again = pickOutfit(CLOSET, {
      tempC: 20,
      raining: false,
      occasion: "casual",
      wornNames: base.outfit!.itemNames,
    });
    expect(again.outfit).not.toBeNull();
    for (const name of again.outfit!.itemNames) {
      expect(base.outfit!.itemNames).not.toContain(name);
    }
  });

  it("warmer (+2) button raises total warmth", () => {
    const base = pickOutfit(CLOSET, { tempC: 20, raining: false, occasion: "casual" });
    const warm = pickOutfit(CLOSET, {
      tempC: 20,
      raining: false,
      occasion: "casual",
      warmerShift: 2,
    });
    expect(warm.outfit!.warmth).toBeGreaterThan(base.outfit!.warmth);
  });

  it("more professional (+1.5) button raises average formality", () => {
    const base = pickOutfit(CLOSET, { tempC: 20, raining: false, occasion: "casual" });
    const pro = pickOutfit(CLOSET, {
      tempC: 20,
      raining: false,
      occasion: "casual",
      formalityShift: 1.5,
    });
    expect(pro.outfit!.formality).toBeGreaterThan(base.outfit!.formality);
  });

  it("never pairs loafers (f4) with shorts (f1)", () => {
    const clashCloset: ClosetCandidate[] = [
      { id: "t", name: "tee", kind: "top", warmth: 1, formality: 2, waterproof: false },
      { id: "b", name: "shorts", kind: "bottom", warmth: 1, formality: 1, waterproof: false },
      { id: "s", name: "loafers", kind: "shoes", warmth: 0, formality: 4, waterproof: false },
    ];
    const res = pickOutfit(clashCloset, { tempC: 28, raining: false, occasion: "casual" });
    expect(res.outfit).toBeNull();
  });

  it("infers sensible local fallback garment tags", () => {
    const parka = inferGarmentTagsFromName("Black Down Parka");
    expect(parka.kind).toBe("outer");
    expect(parka.warmth).toBe(3);
    expect(parka.waterproof).toBe(true);
    expect(parka.color).toBe("Black");
  });
});
