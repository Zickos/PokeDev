// scripts/soft-reset-user.ts
import "dotenv/config";
import { prisma } from "../src/db";

async function main() {
  const [userId] = process.argv.slice(2);
  if (!userId) {
    console.error("Usage: npx ts-node scripts/soft-reset-user.ts <DISCORD_USER_ID>");
    process.exit(1);
  }

  // Efface dépendances
  await prisma.pokemonOwned.deleteMany({ where: { userId } });
  await prisma.inventoryItem.deleteMany({ where: { userId } });
  await prisma.pokedexEntry.deleteMany({ where: { userId } });
  await prisma.badge.deleteMany({ where: { userId } });

  // Remet le profil à neuf
  await prisma.user.update({
    where: { id: userId },
    data: {
      money: 1000,
      regionIndex: 1,
      updatedAt: new Date(),
    },
  });

  console.log(`✅ Soft reset terminé pour user ${userId}.`);
}

main().finally(async () => prisma.$disconnect());
