import { z } from "zod";

export const RegisterSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
});

export const ClosetItemCreateSchema = z.object({
  name: z.string().trim().min(2).max(60),
  kind: z.enum(["top", "bottom", "outer", "shoes"]),
  warmth: z.number().int().min(0).max(4),
  formality: z.number().int().min(1).max(5),
  waterproof: z.boolean().default(false),
  color: z.string().trim().min(2).max(30).default("Neutral"),
  material: z.string().trim().min(2).max(30).default("Cotton"),
  imageDataUrl: z.string().max(6_000_000).optional().nullable(),
  tagSource: z.enum(["manual", "vision", "rule-fallback"]).default("manual"),
});

export const ClosetItemUpdateSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  kind: z.enum(["top", "bottom", "outer", "shoes"]).optional(),
  warmth: z.number().int().min(0).max(4).optional(),
  formality: z.number().int().min(1).max(5).optional(),
  waterproof: z.boolean().optional(),
  color: z.string().trim().min(2).max(30).optional(),
  material: z.string().trim().min(2).max(30).optional(),
  archived: z.boolean().optional(),
});

export const TagPhotoSchema = z.object({
  hintName: z.string().trim().max(80).default(""),
  imageDataUrl: z.string().max(6_000_000).optional().nullable(),
});

export const OutfitRecommendSchema = z.object({
  location: z.string().trim().min(1).max(80).default("New York"),
  tempC: z.number().min(-30).max(55),
  raining: z.boolean().default(false),
  occasion: z.enum(["casual", "work", "formal"]).default("casual"),
  warmerShift: z.number().int().min(-6).max(6).default(0),
  formalityShift: z.number().min(-3).max(3).default(0),
  avoidRepeats: z.boolean().default(true),
  excludeExtraNames: z.array(z.string()).default([]),
});

export const LogOutfitSchema = z.object({
  wornDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  location: z.string().trim().min(1).max(80),
  tempC: z.number().min(-30).max(55),
  raining: z.boolean(),
  occasion: z.enum(["casual", "work", "formal"]),
  itemIds: z.array(z.string()).min(1).max(6),
  itemNames: z.array(z.string()).min(1).max(6),
  requiredWarmth: z.number().int(),
  achievedWarmth: z.number().int(),
  targetFormality: z.number(),
  achievedFormality: z.number(),
  warmerShift: z.number().int().default(0),
  formalityShift: z.number().default(0),
  explanation: z.string().max(500),
});

export const PrivacyUpdateSchema = z.object({
  aiDataConsent: z.boolean(),
});

export const DeleteAccountSchema = z.object({
  confirm: z.literal("DELETE"),
});
