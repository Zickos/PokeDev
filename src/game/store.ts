import { prisma } from "../db";
import type { Item } from "@prisma/client";

// — Users —
export async function ensureUser(userId: string, guildId: string) {
  return prisma.user.upsert({
    where: { id: userId },
    update: { guildId },
    create: { id: userId, guildId, money: 1000 }, // starter money
  });
}

export async function addMoney(userId: string, amount: number) {
  await prisma.user.update({ where: { id: userId }, data: { money: { increment: amount } } });
}

export async function spendMoney(userId: string, amount: number) {
  await prisma.user.update({ where: { id: userId }, data: { money: { decrement: amount } } });
}

// — Inventory —
export async function giveItem(userId: string, itemKey: string, qty: number) {
  const item = await prisma.item.findUnique({ where: { key: itemKey } });
  if (!item) throw new Error(`Item inconnu: ${itemKey}`);
  await prisma.inventoryItem.upsert({
    where: { userId_itemId: { userId, itemId: item.id } },
    update: { qty: { increment: qty } },
    create: { userId, itemId: item.id, qty },
  });
}

export async function takeItem(userId: string, itemKey: string, qty: number) {
  const item = await prisma.item.findUnique({ where: { key: itemKey } });
  if (!item) throw new Error(`Item inconnu: ${itemKey}`);
  const inv = await prisma.inventoryItem.findUnique({
    where: { userId_itemId: { userId, itemId: item.id } }
  });
  if (!inv || inv.qty < qty) throw new Error("Pas assez d'items.");
  await prisma.inventoryItem.update({
    where: { userId_itemId: { userId, itemId: item.id } },
    data: { qty: inv.qty - qty },
  });
}

export async function getInventory(userId: string) {
  return prisma.inventoryItem.findMany({
    where: { userId },
    include: { item: true },
    orderBy: { updatedAt: "desc" },
  });
}

// — Pokédex —
export async function setPokedexSeen(userId: string, speciesId: number) {
  await prisma.pokedexEntry.upsert({
    where: { userId_speciesId: { userId, speciesId } },
    update: { seen: true },
    create: { userId, speciesId, seen: true, caught: false },
  });
}

export async function setPokedexCaught(userId: string, speciesId: number) {
  await prisma.pokedexEntry.upsert({
    where: { userId_speciesId: { userId, speciesId } },
    update: { seen: true, caught: true },
    create: { userId, speciesId, seen: true, caught: true },
  });
}

// — Pokémon possédés —
export async function addPokemonOwned(userId: string, speciesId: number, level: number, shiny = false) {
  return prisma.pokemonOwned.create({
    data: { userId, speciesId, level, isShiny: shiny, inParty: false },
  });
}

export async function listPokemons(userId: string) {
  return prisma.pokemonOwned.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

// — Badges —
export async function giveBadge(userId: string, name: string) {
  await prisma.badge.create({ data: { userId, name } });
}

// ➜ AJOUTE CECI
export async function getOrCreateUser(userId: string, guildId: string) {
  return prisma.user.upsert({
    where: { id: userId },
    update: { guildId },
    create: { id: userId, guildId, money: 1000 },
  });
}

// ➜ AJOUTE CECI
export async function hasStarted(userId: string) {
  const count = await prisma.pokemonOwned.count({ where: { userId } });
  return count > 0;
}
