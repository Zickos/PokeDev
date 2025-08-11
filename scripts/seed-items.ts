import "dotenv/config";
import { prisma } from "../src/db";

async function main() {
  const items = [
    { key: "poke-ball",   name: "Poké Ball",   category: "BALL",  data: { multiplier: 1.0, price: 200 } },
    { key: "great-ball",  name: "Super Ball",  category: "BALL",  data: { multiplier: 1.5, price: 600 } },
    { key: "ultra-ball",  name: "Hyper Ball",  category: "BALL",  data: { multiplier: 2.0, price: 1200 } },
    { key: "master-ball", name: "Master Ball", category: "BALL",  data: { auto: true, price: 0 } },
    { key: "potion",      name: "Potion",      category: "HEAL",  data: { heal: 20, price: 200 } },
    { key: "super-potion",name: "Super Potion",category: "HEAL",  data: { heal: 50, price: 700 } },
    { key: "thunder-stone", name: "Pierre Foudre", category: "EVOLVE", data: {} },
    { key: "fire-stone",    name: "Pierre Feu",    category: "EVOLVE", data: {} },
  ];

  for (const it of items) {
    await prisma.item.upsert({
      where: { key: it.key },
      update: { name: it.name, category: it.category as any, data: it.data },
      create: { key: it.key, name: it.name, category: it.category as any, data: it.data },
    });
  }
  console.log("✅ Items seedés.");
}

main().finally(async () => prisma.$disconnect());
