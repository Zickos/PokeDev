// src/commands/deploy.ts
import { REST, Routes } from "discord.js";

export async function deployCommands(client: any, body: any[]) {
  const token = process.env.DISCORD_TOKEN!;
  const appId = client.user!.id;
  const guildId = process.env.GUILD_ID!.trim();
  const rest = new REST({ version: "10" }).setToken(token);
  return rest.put(Routes.applicationGuildCommands(appId, guildId), { body });
}
