// src/commands/encounter.ts
import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  ChannelType,
} from "discord.js";
import { channelToGen, preloadGen } from "../game/generation";
import { buildDefaultPoolFromGen, rollEncounter } from "../game/encounters";
import { PokeAPI } from "../pokeapi";

// cooldown simple en mémoire (userId -> timestamp)
const lastUse = new Map<string, number>();
const COOLDOWN_MS = 20_000;

export const data = new SlashCommandBuilder()
  .setName("encounter")
  .setDescription("Rencontre un Pokémon (limité à la génération de cette zone)");

export async function execute(interaction: ChatInputCommandInteraction) {
  try {
    await interaction.deferReply();

    // 1) Contexte serveur + nom de zone fiable (supporte threads)
    if (!interaction.inGuild() || !interaction.channel) {
      return interaction.editReply("❌ Utilise cette commande dans un salon du serveur.");
    }

    let channelName: string | null = null;
    const ch = interaction.channel;

    if (ch.type === ChannelType.GuildText || ch.type === ChannelType.GuildAnnouncement) {
      channelName = ch.name;
    } else if ("isThread" in ch && typeof ch.isThread === "function" && ch.isThread()) {
      channelName = ch.parent?.name ?? null;
    }

    if (!channelName) {
      return interaction.editReply("❌ Utilise cette commande dans un salon texte (ou thread) du serveur.");
    }

    // 2) Cooldown
    const now = Date.now();
    const prev = lastUse.get(interaction.user.id) || 0;
    const remain = COOLDOWN_MS - (now - prev);
    if (remain > 0) {
      const s = Math.ceil(remain / 1000);
      return interaction.editReply(`⏳ Patiente encore ${s}s avant une nouvelle rencontre.`);
    }
    lastUse.set(interaction.user.id, now);

    // 3) Génération depuis le nom (#zone-kanto, #zone-johto, ...)
    const gen = channelToGen(channelName);
    if (!gen) {
      return interaction.editReply(
        "❌ Lance la commande dans un salon `#zone-...` reconnu (kanto/johto/hoenn/sinnoh/unys/kalos/alola/galar/hisui/paldea)."
      );
    }

    // 4) Précharger + whitelist de la génération
    await preloadGen(gen);
    const g = await PokeAPI.generation(gen);
    const allowed = new Set<number>(g.pokemon_species.map(s => Number(s.url.split("/").slice(-2)[0])));

    // 5) Pool par défaut (20 espèces aléatoires, niv 3–8), tirage, affichage
    const defaultPool = buildDefaultPoolFromGen([...allowed], 20, 3, 8);
    const { species_id, level } = rollEncounter(defaultPool);
    const poke = await PokeAPI.pokemon(species_id);

    const sprite =
      poke.sprites?.front_default ??
      poke.sprites?.other?.["official-artwork"]?.front_default ??
      poke.sprites?.other?.home?.front_default ??
      null;

    const embed = new EmbedBuilder()
      .setTitle("🌿 Rencontre !")
      .setDescription(`Tu tombes sur **${poke.name}** (id: ${species_id}) — niv. **${level}**`)
      .setThumbnail(sprite)
      .setFooter({ text: `Génération ${gen}` });

    await interaction.editReply({ embeds: [embed] });
  } catch (err: any) {
    console.error("encounter error:", err?.message || err);
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply("❌ Impossible de générer une rencontre pour le moment.");
    } else {
      await interaction.reply({ content: "❌ Impossible de générer une rencontre pour le moment.", ephemeral: true });
    }
  }
}
