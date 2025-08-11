import {
  Client,
  TextChannel,
  ChannelType,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ThreadAutoArchiveDuration,
} from "discord.js";
import { PokeAPI } from "../pokeapi";
import { preloadGen } from "../game/generation";
import { buildDefaultPoolFromGen, rollEncounter } from "../game/encounters";

// ---- réglages anti-spam ----
const MIN_INTERVAL_MS = 4 * 60 * 1000;  // 4 min
const MAX_INTERVAL_MS = 7 * 60 * 1000;  // 7 min
const CHANNEL_COOLDOWN_MS = 6 * 60 * 1000; // min entre 2 spawns dans le même salon
const DESPAWN_MS = 2 * 60 * 1000;       // un spawn vit 2 minutes
const MAX_CONCURRENT_SPAWNS = 2;        // budget global

// état mémoire
const lastSpawnPerChannel = new Map<string, number>();
const activeSpawnByChannel = new Map<string, { messageId: string; expiresAt: number }>();

function nameToGenByZoneName(name: string): number | null {
  const n = name.toLowerCase();
  if (n.startsWith("zone-kanto")) return 1;
  if (n.startsWith("zone-johto")) return 2;
  if (n.startsWith("zone-hoenn")) return 3;
  if (n.startsWith("zone-sinnoh")) return 4;
  if (n.startsWith("zone-unys") || n.startsWith("zone-unova")) return 5;
  if (n.startsWith("zone-kalos")) return 6;
  if (n.startsWith("zone-alola")) return 7;
  if (n.startsWith("zone-galar") || n.startsWith("zone-hisui")) return 8;
  if (n.startsWith("zone-paldea")) return 9;
  return null;
}

async function getZoneTextChannels(client: Client, guildId: string): Promise<TextChannel[]> {
  const guild = await client.guilds.fetch(guildId);
  const channels = await guild.channels.fetch();
  const out: TextChannel[] = [];
  for (const ch of channels.values()) {
    if (!ch) continue;
    if (ch.type === ChannelType.GuildText && ch.name.toLowerCase().startsWith("zone-")) {
      const me = guild.members.me!;
      const perms = ch.permissionsFor(me);
      if (perms?.has("ViewChannel") && perms?.has("SendMessages")) out.push(ch as TextChannel);
    }
  }
  return out;
}

function pickZoneRandom(chs: TextChannel[]): TextChannel | null {
  const now = Date.now();
  const free = chs.filter(c => {
    const active = activeSpawnByChannel.get(c.id);
    if (active && active.expiresAt > now) return false; // déjà un spawn actif ici
    const last = lastSpawnPerChannel.get(c.id) || 0;
    return now - last >= CHANNEL_COOLDOWN_MS;
  });
  const pool = free.length ? free : chs.filter(c => !activeSpawnByChannel.get(c.id)); // fallback: zones sans spawn actif
  if (!pool.length) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

async function despawnMessage(ch: TextChannel, messageId: string) {
  try {
    const msg = await ch.messages.fetch(messageId);

    // Remplace tous les composants par un seul bouton désactivé
    const disabledRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId("expired")
        .setLabel("⏳ Expiré")
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(true)
    );

    await msg.edit({
      content: "⏳ Le Pokémon sauvage s'enfuit…",
      components: [disabledRow],
    });
  } catch {
    // message supprimé ou introuvable -> on ignore
  }
}



export async function spawnOnce(client: Client, guildId: string) {
  // budget global
  const now = Date.now();
  // purge actifs expirés
  for (const [cid, info] of activeSpawnByChannel) {
    if (info.expiresAt <= now) activeSpawnByChannel.delete(cid);
  }
  if (activeSpawnByChannel.size >= MAX_CONCURRENT_SPAWNS) return;

  const zones = await getZoneTextChannels(client, guildId);
  if (!zones.length) return;

  const zone = pickZoneRandom(zones);
  if (!zone) return;

  const gen = nameToGenByZoneName(zone.name);
  if (!gen) return;

  await preloadGen(gen);
  const g = await PokeAPI.generation(gen);
  const allowed = new Set<number>(g.pokemon_species.map(s => Number(s.url.split("/").slice(-2)[0])));

  const pool = buildDefaultPoolFromGen([...allowed], 20, 3, 8);
  const { species_id, level } = rollEncounter(pool);
  const poke = await PokeAPI.pokemon(species_id);

  const sprite =
    poke.sprites?.front_default ??
    poke.sprites?.other?.["official-artwork"]?.front_default ??
    poke.sprites?.other?.home?.front_default ??
    null;

  const embed = new EmbedBuilder()
    .setTitle(`🌿 Un Pokémon sauvage apparaît !`)
    .setDescription(`**${poke.name}** sauvage (id: ${species_id}) — niv. **${level}**`)
    .setThumbnail(sprite)
    .setFooter({ text: `Génération ${gen} • Utilisez le bouton pour tenter la capture` });

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`try-catch:${species_id}:${level}:${Date.now()}`) // spawnId = timestamp
      .setLabel("🎯 Tenter la capture")
      .setStyle(ButtonStyle.Primary)
  );

  // OPTION: spawn en thread pour réduire le bruit
  const msg = await zone.send({ embeds: [embed], components: [row] });
  // const thread = await msg.startThread({ name: `${poke.name} sauvage`, autoArchiveDuration: ThreadAutoArchiveDuration.OneHour });
  // await thread.send({ embeds: [embed], components: [row] });

  activeSpawnByChannel.set(zone.id, { messageId: msg.id, expiresAt: now + DESPAWN_MS });
  lastSpawnPerChannel.set(zone.id, now);

  // désactiver le bouton à l'expiration
  setTimeout(() => despawnMessage(zone, msg.id), DESPAWN_MS);
}

export function startSpawnLoop(client: Client, guildId: string) {
  // premier spawn après 20–40s
  setTimeout(() => spawnOnce(client, guildId), 20_000 + Math.random() * 20_000);

  // boucle avec intervalle aléatoire
  const tick = async () => {
    try { await spawnOnce(client, guildId); } catch (e) { /* ignore */ }
    const next = MIN_INTERVAL_MS + Math.random() * (MAX_INTERVAL_MS - MIN_INTERVAL_MS);
    setTimeout(tick, next);
  };
  setTimeout(tick, MIN_INTERVAL_MS);
}
