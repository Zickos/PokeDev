// src/interactions/buttons/starter.ts
import { MessageFlags, EmbedBuilder, type ButtonInteraction } from "discord.js";
import { ensureUser, hasStarted, setPokedexCaught, addPokemonOwned, giveItem } from "../../game/store";
import { PokeAPI } from "../../pokeapi";

export async function handleStarterButton(interaction: ButtonInteraction) {
  const speciesId = Number(interaction.customId.split(":")[1] || "0");
  if (!speciesId) {
    return interaction.reply({ content: "❌ Starter invalide.", flags: MessageFlags.Ephemeral });
  }

  await ensureUser(interaction.user.id, interaction.guildId!);

  if (await hasStarted(interaction.user.id)) {
    return interaction.reply({ content: "Tu as déjà choisi ton starter. 👌", flags: MessageFlags.Ephemeral });
  }

  await setPokedexCaught(interaction.user.id, speciesId);
  await addPokemonOwned(interaction.user.id, speciesId, 5);
  await giveItem(interaction.user.id, "poke-ball", 10);
  await giveItem(interaction.user.id, "potion", 2);

  const p = await PokeAPI.pokemon(speciesId);
  const sprite =
    p.sprites?.front_default ??
    p.sprites?.other?.["official-artwork"]?.front_default ??
    p.sprites?.other?.home?.front_default ?? null;

  const embed = new EmbedBuilder().setTitle(p.name);
  if (sprite) embed.setThumbnail(sprite);

  return interaction.reply({
    content: `🎉 Tu commences avec **${p.name}** (niv 5) ! + **10 Poké Ball** et **2 Potions**.`,
    embeds: [embed],
    flags: MessageFlags.Ephemeral,
  });
}
