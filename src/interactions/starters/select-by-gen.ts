// src/interactions/starters/select-by-gen.ts
import {
  MessageFlags,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  type ButtonInteraction,
  type StringSelectMenuInteraction,
} from "discord.js";
import { STARTERS_BY_GEN } from "../../game/starters";
import { ensureUser, hasStarted, setPokedexCaught, addPokemonOwned, giveItem } from "../../game/store";
import { PokeAPI } from "../../pokeapi";

// Bouton "pick-gen:<gen>"
export async function handlePickGenButton(interaction: ButtonInteraction) {
  const gen = Number(interaction.customId.split(":")[1] || 0);
  if (!gen || !STARTERS_BY_GEN[gen]) {
    return interaction.reply({ content: "Génération invalide.", flags: MessageFlags.Ephemeral });
  }

  await ensureUser(interaction.user.id, interaction.guildId!);
  if (await hasStarted(interaction.user.id)) {
    return interaction.reply({ content: "Tu as déjà choisi ton starter. 👌", flags: MessageFlags.Ephemeral });
  }

  // Récupère noms depuis PokeAPI (3 Pokémon)
  const ids = STARTERS_BY_GEN[gen];
  type Starter = { id: number; name: string };
  const starters: Starter[] = await Promise.all(
    ids.map(async (id: number): Promise<Starter> => {
      const p = await PokeAPI.pokemon(id);
      return { id, name: p.name };
    })
  );

  const menu = new StringSelectMenuBuilder()
    .setCustomId(`starter-select:${gen}`)
    .setPlaceholder(`Choisis ton starter (Génération ${gen})`)
    .setMinValues(1)
    .setMaxValues(1)
    .addOptions(
      ...starters.map((s: Starter) => ({
        label: `#${s.id} ${s.name}`,
        value: String(s.id),
      }))
    );

  const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);

  return interaction.reply({
    content: `Choisis ton **Pokémon de départ** (Gen ${gen}) :`,
    components: [row],
    flags: MessageFlags.Ephemeral,
  });
}

// Menu "starter-select:<gen>" (une seule valeur)
export async function handleStarterSelect(interaction: StringSelectMenuInteraction) {
  const [, genStr] = interaction.customId.split(":");
  const gen = Number(genStr);
  const speciesId = Number(interaction.values[0]);

  await ensureUser(interaction.user.id, interaction.guildId!);
  if (await hasStarted(interaction.user.id)) {
    return interaction.reply({ content: "Tu as déjà choisi ton starter. 👌", flags: MessageFlags.Ephemeral });
  }

  // Donne le starter + items de départ
  await setPokedexCaught(interaction.user.id, speciesId);
  await addPokemonOwned(interaction.user.id, speciesId, 5);
  await giveItem(interaction.user.id, "poke-ball", 10);
  await giveItem(interaction.user.id, "potion", 2);

  const p = await PokeAPI.pokemon(speciesId);
  const sprite =
    p.sprites?.front_default ??
    p.sprites?.other?.["official-artwork"]?.front_default ??
    p.sprites?.other?.home?.front_default ??
    null;

  await interaction.update({
    content: `🎉 Tu commences avec **${p.name}** (niv 5, Gen ${gen}) ! + **10 Poké Ball** et **2 Potions**.`,
    components: [],
    ...(sprite ? { embeds: [{ title: p.name, thumbnail: { url: sprite } }] } : {}),
  });
}
