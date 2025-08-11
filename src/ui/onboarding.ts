import {
  Client, TextChannel, ChannelType,
  EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle
} from "discord.js";

export async function postStarterPanel(client: Client, guildId: string, channelId: string) {
  const guild = await client.guilds.fetch(guildId);
  const ch = await guild.channels.fetch(channelId);
  if (!ch || ch.type !== ChannelType.GuildText) return;

  const channel = ch as TextChannel;

  // Nettoie les anciens panneaux du bot
  const recent = await channel.messages.fetch({ limit: 20 });
  for (const m of recent.filter(m => m.author.id === client.user!.id).values()) {
    try { await m.delete(); } catch {}
  }

  const embed = new EmbedBuilder()
    .setTitle("🌟 Bienvenue dans l’aventure")
    .setDescription("Choisis d’abord une **génération** (1 à 9), puis ton Pokémon de départ.");

  // 9 boutons (3 par ligne)
  const rows: ActionRowBuilder<ButtonBuilder>[] = [];
  for (let i = 1; i <= 9; i += 3) {
    rows.push(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId(`pick-gen:${i}`).setLabel(`Gen ${i}`).setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId(`pick-gen:${i+1}`).setLabel(`Gen ${i+1}`).setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId(`pick-gen:${i+2}`).setLabel(`Gen ${i+2}`).setStyle(ButtonStyle.Primary),
      )
    );
  }

  await channel.send({ embeds: [embed], components: rows });
}