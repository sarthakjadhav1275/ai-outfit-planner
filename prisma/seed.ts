import bcrypt from "bcryptjs";
import { PrismaClient, type GarmentKind } from "@prisma/client";

const prisma = new PrismaClient();

// Exact 12-item closet from Roadmap Lab 5 (`outfit_lab.py`)
const DEMO_CLOSET: Array<{
  name: string;
  kind: GarmentKind;
  warmth: number;
  formality: number;
  waterproof: boolean;
  color: string;
  material: string;
  imagePath: string;
}> = [
  { name: "Tee", kind: "top", warmth: 1, formality: 1, waterproof: false, color: "White", material: "Cotton", imagePath: "/garments/tee.jpg" },
  { name: "Shirt", kind: "top", warmth: 1, formality: 3, waterproof: false, color: "Sky Blue", material: "Oxford Cotton", imagePath: "/garments/shirt.jpg" },
  { name: "Sweater", kind: "top", warmth: 2, formality: 2, waterproof: false, color: "Oatmeal", material: "Merino Wool", imagePath: "/garments/sweater.jpg" },
  { name: "Shorts", kind: "bottom", warmth: 1, formality: 1, waterproof: false, color: "Stone", material: "Chino Cotton", imagePath: "/garments/shorts.jpg" },
  { name: "Jeans", kind: "bottom", warmth: 2, formality: 2, waterproof: false, color: "Indigo", material: "Denim", imagePath: "/garments/jeans.jpg" },
  { name: "Chinos", kind: "bottom", warmth: 2, formality: 3, waterproof: false, color: "Olive Charcoal", material: "Wool Blend", imagePath: "/garments/chinos.jpg" },
  { name: "Rain Jacket", kind: "outer", warmth: 2, formality: 2, waterproof: true, color: "Slate Blue", material: "Technical Shell", imagePath: "/garments/rain-jacket.jpg" },
  { name: "Blazer", kind: "outer", warmth: 2, formality: 4, waterproof: false, color: "Espresso", material: "Structured Wool", imagePath: "/garments/blazer.jpg" },
  { name: "Parka", kind: "outer", warmth: 3, formality: 2, waterproof: false, color: "Dark Brown", material: "Down Nylon", imagePath: "/garments/parka.jpg" },
  { name: "Sneakers", kind: "shoes", warmth: 0, formality: 1, waterproof: false, color: "Off-White", material: "Leather", imagePath: "/garments/sneakers.jpg" },
  { name: "Boots", kind: "shoes", warmth: 0, formality: 2, waterproof: true, color: "Dark Brown", material: "Waterproof Leather", imagePath: "/garments/boots.jpg" },
  { name: "Loafers", kind: "shoes", warmth: 0, formality: 4, waterproof: false, color: "Black", material: "Calfskin", imagePath: "/garments/loafers.jpg" },
];

async function main() {
  const email = "nina@fold.local";
  const passwordHash = await bcrypt.hash("FoldPass123!", 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: { name: "Nina Patel" },
    create: {
      name: "Nina Patel",
      email,
      passwordHash,
      aiDataConsent: false,
    },
  });

  // Idempotent 12-item Lab 5 closet
  const existing = await prisma.closetItem.findMany({ where: { userId: user.id } });
  const existingNames = new Set(existing.map((i) => i.name.toLowerCase()));
  for (const item of DEMO_CLOSET) {
    if (!existingNames.has(item.name.toLowerCase())) {
      await prisma.closetItem.create({
        data: {
          userId: user.id,
          ...item,
          tagSource: "manual",
        },
      });
    }
  }

  // Idempotent outfit history (2 days ago + yesterday so "No repeats" works visibly!)
  const logCount = await prisma.outfitLog.count({ where: { userId: user.id } });
  if (logCount === 0) {
    const allItems = await prisma.closetItem.findMany({ where: { userId: user.id } });
    const byName = new Map(allItems.map((i) => [i.name, i]));

    const twoDaysAgo = new Date();
    twoDaysAgo.setUTCDate(twoDaysAgo.getUTCDate() - 2);
    const yesterday = new Date();
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);

    const pickIds = (names: string[]) =>
      names.map((n) => byName.get(n)?.id).filter((x): x is string => Boolean(x));

    await prisma.outfitLog.createMany({
      data: [
        {
          userId: user.id,
          wornDate: twoDaysAgo.toISOString().slice(0, 10),
          location: "London",
          tempC: 15,
          raining: true,
          occasion: "casual",
          itemIds: pickIds(["Sweater", "Jeans", "Rain Jacket", "Boots"]),
          itemNames: ["Sweater", "Jeans", "Rain Jacket", "Boots"],
          requiredWarmth: 5,
          achievedWarmth: 6,
          targetFormality: 2.0,
          achievedFormality: 2.0,
          explanation: "Warmth 6 vs target 5 (15°C), formality 2.00 (spread 0 ≤ 2). Rain rule satisfied with waterproof protection.",
        },
        {
          userId: user.id,
          wornDate: yesterday.toISOString().slice(0, 10),
          location: "New York",
          tempC: 20,
          raining: false,
          occasion: "work",
          itemIds: pickIds(["Shirt", "Chinos", "Blazer", "Loafers"]),
          itemNames: ["Shirt", "Chinos", "Blazer", "Loafers"],
          requiredWarmth: 3,
          achievedWarmth: 5,
          targetFormality: 3.5,
          achievedFormality: 3.5,
          explanation: "Warmth 5 vs target 3 (20°C), formality 3.50 (spread 1 ≤ 2). Yesterday's look excludes these pieces when no-repeat is on.",
        },
      ],
    });
  }

  const finalCount = await prisma.closetItem.count({ where: { userId: user.id } });
  const logs = await prisma.outfitLog.count({ where: { userId: user.id } });
  console.log(`Seeded Fold: ${finalCount} closet items and ${logs} outfit logs for nina@fold.local / FoldPass123!`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
