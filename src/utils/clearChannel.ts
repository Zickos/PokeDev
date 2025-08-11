// src/utils/clearZones.ts
import { Client, ChannelType, TextChannel } from "discord.js";

async function clearChannelMessages(channel: TextChannel) {
  try {
    let batch;
    do {
      batch = await channel.messages.fetch({ limit: 100 });
      if (batch.size > 0) await channel.bulkDelete(batch, true); // ignore >14j
    } while (batch.size >= 2);
    console.log(`🧹 Salon ${channel.name} nettoyé.`);
  } catch (err) {
    console.error(`Erreur clear ${channel.id}:`, err);
  }
}

export async function clearAllZones(client: Client, guildId: string) {
  const guild = await client.guilds.fetch(guildId);
  const chans = await guild.channels.fetch();
  for (const ch of chans.values()) {
    if (ch && ch.type === ChannelType.GuildText && ch.name.toLowerCase().startsWith("zone-")) {
      await clearChannelMessages(ch as TextChannel);
    }
  }
}

export function startZonesAutoClear(client: Client, guildId: string) {
  // ⚠️ petit délai au démarrage pour ne pas effacer le panneau/spawns tout de suite
  setTimeout(() => clearAllZones(client, guildId), 5 * 60 * 1000); // 5 min
  setInterval(() => clearAllZones(client, guildId), 60 * 60 * 1000); // 1h
}
