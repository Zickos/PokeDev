import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { getPokemon, getPokemonSpecies } from "../pokeapi";

export const data = new SlashCommandBuilder()
  .setName("pokedex")
  .setDescription("Affiche les infos d'un Pokémon")
  .addStringOption(option =>
    option.setName("nom")
      .setDescription("Nom ou ID du Pokémon")
      .setRequired(true)
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  const name = interaction.options.getString("nom", true).toLowerCase();
  await interaction.deferReply();

  try {
    const pokemon: any = await getPokemon(name);
    const species: any = await getPokemonSpecies(name);

    const flavorFr =
      species.flavor_text_entries.find((e: any) => e.language?.name === "fr")?.flavor_text
      ?? species.flavor_text_entries.find((e: any) => e.language?.name === "en")?.flavor_text
      ?? "Aucune description disponible.";

    const types = pokemon.types.map((t: any) => t.type.name).join(", ");
    const stats = pokemon.stats.map((s: any) => `${s.stat.name}: ${s.base_stat}`).join("\n");

    const embed = new EmbedBuilder()
      .setTitle(`${pokemon.name} (#${pokemon.id})`)
      .setDescription(flavorFr.replace(/\u000c/g, " ")) // nettoie les retours bizarres
      .setThumbnail(pokemon.sprites?.front_default ?? null)
      .addFields(
        { name: "Types", value: types || "—", inline: true },
        { name: "Stats", value: stats || "—", inline: true },
        { name: "Capture Rate", value: String(species.capture_rate ?? "—"), inline: true },
      );

    await interaction.editReply({ embeds: [embed] });
  } catch (err) {
    console.error(err);
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply("Pokémon introuvable !");
    } else {
      await interaction.reply({ content: "Pokémon introuvable !", ephemeral: true });
    }
  }
}
