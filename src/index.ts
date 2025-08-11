// src/index.ts
import { Client, GatewayIntentBits } from "discord.js";
import "dotenv/config";
import { onReady } from "./system/ready";
import { onInteraction } from "./interactions/router";

if (!process.env.DISCORD_TOKEN) { console.error("❌ DISCORD_TOKEN manquant dans .env"); process.exit(1); }
if (!process.env.GUILD_ID) { console.error("❌ GUILD_ID manquant dans .env"); process.exit(1); }

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// ✅ on passe le handler retourné par onReady(client)
client.once("ready", onReady(client));
client.on("interactionCreate", onInteraction);

client.login(process.env.DISCORD_TOKEN);
