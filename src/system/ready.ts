// src/system/ready.ts
import type { Client } from "discord.js";
import { preloadGen } from "../game/generation";
import { startSpawnLoop } from "../spawn/spawnScheduler";
import { postStarterPanel } from "../ui/onboarding";
import { startZonesAutoClear } from "../utils/clearChannel";

export function onReady(client: Client) {
  return async () => {
    console.log(`🤖 Connecté en tant que ${client.user?.tag}`);

    for (const g of [1,2,3,4,5,6,7,8,9]) { try { await preloadGen(g); } catch {} }
    console.log("📦 Générations préchargées.");

    const guildId = process.env.GUILD_ID!;
    const startChannelId = process.env.START_CHANNEL_ID?.trim();
    if (startChannelId) {
      await postStarterPanel(client, guildId, startChannelId);
      console.log("🧭 Panneau de démarrage publié.");
    } else {
      console.warn("⚠️ START_CHANNEL_ID non défini.");
    }

    startSpawnLoop(client, guildId);
    console.log("⏱️  Boucle de spawns automatiques démarrée.");

    // ✅ clear auto des zones (avec délai initial dans clearZones.ts)
    startZonesAutoClear(client, guildId);
    console.log("🧹 Clear automatique des zones activé.");
  };
}
