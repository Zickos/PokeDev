// scripts/setup-server.js
// Purge (script-only ou totale) puis recrée la structure Kanto minimaliste : zone-kanto + arènes.
// Prérequis: npm i discord.js dotenv
const {
  Client,
  GatewayIntentBits,
  ChannelType,
  PermissionsBitField,
  OverwriteType,
} = require("discord.js");
require("dotenv").config();

const { DISCORD_TOKEN, GUILD_ID, PURGE_MODE } = process.env;
if (!DISCORD_TOKEN || !GUILD_ID) {
  console.error("❌ DISCORD_TOKEN et/ou GUILD_ID manquants dans .env");
  process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// ---------- CONFIG CIBLE ----------
const ROLES_CFG = {
  staff: "Staff",
  bot: "Bot",
  badges: ["Boulder","Cascade","Thunder","Rainbow","Soul","Marsh","Volcano","Earth"],
};

/**
 * Définition des régions et des canaux "arènes" OFFICIELS.
 * - Pour la plupart des régions: 8 arènes (canaux arene-<ville>).
 * - Alola: pas d'arènes -> épreuves (epreuve-<lieu>).
 * - Hisui: pas d'arènes -> seigneurs (seigneur-<noble>).
 * - Galar: arènes classiques.
 * - "Galar-Hisui": on crée DEUX catégories: Galar (arènes) et Hisui (seigneurs).
 *
 * Noms FR courants; ajuste si tu préfères d’autres dénominations locales.
 */
const REGION_DEFS = [
  // Système (catégorie commune)
  {
    category: "00—Système",
    kind: "system",
    visibility: "public",
    zoneChannel: null,
    arenas: [], // géré plus bas
    systemChannels: [
      { name: "annonces", readonly: true, topic: "Annonces du staff/bot" },
      { name: "logs-combat", readonly: true, topic: "Logs combats PNJ/PvP" },
    ],
  },

  // KANTO (8 arènes)
  {
    category: "10—Kanto",
    kind: "region",
    visibility: "public",
    zoneChannel: { name: "zone-kanto", topic: "Rencontres — Kanto" },
    arenas: [
      "Argenta",         // Brock
      "Azuria",          // Ondine
      "Carmin-sur-mer",  // Major Bob
      "Celadopole",      // Erika
      "Parmanie",        // Koga
      "Safrania",        // Morgane
      "Cramois'Île",     // Auguste
      "Jadielle",        // Giovanni
    ],
  },

  // JOHTO (8 arènes)
  {
    category: "10—Johto",
    kind: "region",
    visibility: "public",
    zoneChannel: { name: "zone-johto", topic: "Rencontres — Johto" },
    arenas: [
      "Mauville",   // Albert (Violet City)
      "Ecorcie",    // Hector (Azalea)
      "Doublonville", // Blanche (Goldenrod)
      "Rosalia",    // Mortimer (Ecruteak)
      "Oliville",   // Jasmine
      "Irisia",     // Chuck (Cianwood)
      "Acajou",     // Frédo (Mahogany)
      "Ebenelle",   // Sandra (Blackthorn)
    ],
  },

  // HOENN (8 arènes)
  {
    category: "10—Hoenn",
    kind: "region",
    visibility: "public",
    zoneChannel: { name: "zone-hoenn", topic: "Rencontres — Hoenn" },
    arenas: [
      "Merouville",     // Roxanne (Rustboro)
      "Myokara",        // Brawly (Dewford)
      "Lavandia",       // Voltère (Mauville)
      "Vermilava",      // Adriane (Lavaridge)
      "Clementi-ville", // Norman (Petalburg)
      "Cimetronelle",   // Alizée (Fortree)
      "Algatia",        // Tatia & Lévi (Mossdeep)
      "Atalanopolis",   // Juan/Adriane (Sootopolis)
    ],
  },

  // SINNOH (8 arènes)
  {
    category: "10—Sinnoh",
    kind: "region",
    visibility: "public",
    zoneChannel: { name: "zone-sinnoh", topic: "Rencontres — Sinnoh" },
    arenas: [
      "Charbourg",   // Pierrick (Oreburgh)
      "Vestigion",   // Flo (Eterna)
      "Unionpolis",  // Fantominus... (Hearthome) [Fantina]
      "Voilaroc",    // Mélina (Veilstone)
      "Verchamps",   // Lovis (Pastoria) [Crasher Wake]
      "Joliberges",  // Charles (Canalave) [Byron]
      "Frimapic",    // Gladys (Snowpoint)
      "Rivamar",     // Tanguy (Sunyshore)
    ],
  },

  // UNYS (Unova) — 8 arènes
  {
    category: "10—Unys",
    kind: "region",
    visibility: "public",
    zoneChannel: { name: "zone-unys", topic: "Rencontres — Unys" },
    arenas: [
      "Ogoesse",     // Cilan/Cress/Chili (Striaton)
      "Maillard",    // Artie (Nacrene)
      "Méanville",   // Inezia (Nimbasa)
      "Port-Yoneuve",// Bardane (Driftveil)
      "Mistral",     // Carolina (Mistralton)
      "Flocombe",    // Hadrien (Icirrus)
      "Janusia",     // Watson/Iris (Opelucid)
      "Ondes-sur-Mer", // Maris? (Humilau) [BW2] — ajuste si tu veux la liste BW1 stricte
    ],
  },

  // KALOS — 8 arènes
  {
    category: "10—Kalos",
    kind: "region",
    visibility: "public",
    zoneChannel: { name: "zone-kalos", topic: "Rencontres — Kalos" },
    arenas: [
      "Neuvartault", // Violette (Santalune)
      "Relifac-le-Haut", // Lino (Cyllage) [FR souvent "Relifac-le-Haut"]
      "Yantreizh",   // Lem (Shalour)
      "Port-Tempères", // Amaro (Coumarine)
      "Illumis",     // Lem (Lumiose) [varie selon badge order]
      "Romant-sous-Bois", // Valérie (Laverre)
      "Anistar",     // Astera (Anistar) [FR "Flusselles/Anistar" -> garde Anistar]
      "Frimapic",    // Urara (Snowbelle) [Snowbelle FR "Frimapic" — déjà utilisé à Sinnoh, renomme si tu veux]
    ],
  },

  // ALOLA — pas d'arènes -> épreuves/kahunas (exemples)
  {
    category: "10—Alola",
    kind: "trials",
    visibility: "public",
    zoneChannel: { name: "zone-alola", topic: "Rencontres — Alola" },
    trials: [
      "Jungle Sombrefeuille",
      "Colline Clapotis",
      "Caverne Verdoyante",
      "Desert Haina",
      "Mont Ardent",
      "Village Toko",
      "Parc de Malié",
      "Mont Lanakila",
    ],
  },

  // GALAR — 8 arènes
  {
    category: "10—Galar",
    kind: "region",
    visibility: "public",
    zoneChannel: { name: "zone-galar", topic: "Rencontres — Galar" },
    arenas: [
      "Greenbury",   // Milo (Turffield)
      "Skifford",    // Donna (Hulbury)
      "Motorby",     // Kabu (Motostoke)
      "Old Chister", // Fabien (Stow-on-Side)
      "Ludester",    // Sally (Circhester)
      "Corrifey",    // Faïza (Ballonlea)
      "Smashings",   // Chaz (Spikemuth) [FR "Smashings"]
      "Kickenham",   // Roy (Hammerlocke)
    ],
  },

  // HISUI — pas d'arènes -> seigneurs (exemples)
  {
    category: "10—Hisui",
    kind: "nobles",
    visibility: "public",
    zoneChannel: { name: "zone-hisui", topic: "Rencontres — Hisui" },
    nobles: [
      "Grand Cheniselle",
      "Ursaking",
      "Bargantua Blanc",
      "Cerbyllin",
      "Gueriaigle de Hisui",
      "Arcanin de Hisui",
      "Fragilady de Hisui",
      "Hachécateur",
    ],
  },

  // PALDEA — 8 arènes
  {
    category: "10—Paldea",
    kind: "region",
    visibility: "public",
    zoneChannel: { name: "zone-paldea", topic: "Rencontres — Paldea" },
    arenas: [
      "Mesplateaux", // Grusha (Glaseado) — ordre ajustable
      "Cortondo",    // Katy
      "Levalendra",  // Brassius (Artazon)
      "Porto Marinada", // Kofu (Cascarrafa) [FR noms varient, ajuste si besoin]
      "Los Tazones", // Iono (Levincia)
      "Frescale",    // Larry (Medali)
      "Auroscanion", // Ryme (Montenevera)
      "Ferreza",     // Tulip (Alfornada)
    ],
  },
];

/** Construit le tableau final des catégories avec leurs canaux */
function buildCategories() {
  const cats = [];

  for (const def of REGION_DEFS) {
    if (def.kind === "system") {
      cats.push({
        name: def.category,
        visibility: def.visibility,
        channels: def.systemChannels.map(c => ({
          name: c.name,
          type: ChannelType.GuildText,
          readonly: !!c.readonly,
          topic: c.topic || null,
        })),
      });
      continue;
    }

    // Catégorie de région
    const regionChannels = [];

    if (def.zoneChannel) {
      regionChannels.push({
        name: def.zoneChannel.name,
        type: ChannelType.GuildText,
        topic: def.zoneChannel.topic || null,
      });
    }

    if (def.kind === "region") {
      // Arènes classiques
      for (const city of def.arenas) {
        const slug = city.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        regionChannels.push({
          name: `arene-${slug}`,
          type: ChannelType.GuildText,
          arena: true,
          topic: `Arène — ${city}`,
        });
      }
    } else if (def.kind === "trials") {
      // Alola: épreuves au lieu d'arènes
      for (const place of def.trials || []) {
        const slug = place.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        regionChannels.push({
          name: `epreuve-${slug}`,
          type: ChannelType.GuildText,
          arena: true, // on garde le même traitement (threads combats)
          topic: `Épreuve — ${place}`,
        });
      }
    } else if (def.kind === "nobles") {
      // Hisui: seigneurs
      for (const noble of def.nobles || []) {
        const slug = noble.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        regionChannels.push({
          name: `seigneur-${slug}`,
          type: ChannelType.GuildText,
          arena: true,
          topic: `Seigneur — ${noble}`,
        });
      }
    }

    cats.push({
      name: def.category,
      visibility: def.visibility,
      channels: regionChannels,
    });
  }

  return cats;
}

const CATEGORIES_CFG = buildCategories();


// ---------- HELPERS ----------
const allow = (...bits) => new PermissionsBitField(bits).bitfield;
const deny  = (...bits) => new PermissionsBitField(bits).bitfield;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(...a);
const warn = (...a) => console.warn(...a);

async function safeDeleteChannel(ch, reason) {
  try { await ch.delete(reason); }
  catch (e) { warn(`  ⚠️  Suppression canal échouée (${ch.name || ch.id}):`, e.message); }
}

async function safeDeleteRole(role, reason) {
  try {
    if (role.editable && !role.managed && role.name !== "@everyone") {
      await role.delete(reason);
    } else {
      warn(`  ⚠️  Rôle non supprimé (non gérable/managed): ${role.name}`);
    }
  } catch (e) {
    warn(`  ⚠️  Suppression rôle échouée (${role.name}):`, e.message);
  }
}

// Purge ciblée : ce que ce script crée
async function purgeScriptArtifacts(guild) {
  log("🧹 Purge ciblée (script)…");
  await guild.channels.fetch();
  await guild.roles.fetch();

  const catNames = new Set(["00—Système","10—Kanto"]);
  const chanNames = new Set(["zone-kanto","annonces","logs-combat"]);
  const isArenaName = (n) => n && n.startsWith("arene-");

  // 1) supprimer canaux (non catégories) par nom + tous arene-*
  for (const ch of guild.channels.cache.values()) {
    if (ch.type === ChannelType.GuildCategory) continue;
    if (chanNames.has(ch.name) || isArenaName(ch.name)) {
      await safeDeleteChannel(ch, "Purge (script)");
      await sleep(150);
    }
  }

  // 2) supprimer catégories ciblées
  for (const cat of guild.channels.cache.values()) {
    if (cat.type === ChannelType.GuildCategory && catNames.has(cat.name)) {
      // supprimer d'abord les enfants restants (au cas où)
      for (const child of cat.children.cache.values()) {
        await safeDeleteChannel(child, "Purge (script) children");
        await sleep(150);
      }
      await safeDeleteChannel(cat, "Purge (script) category");
      await sleep(150);
    }
  }

  // 3) supprimer rôles créés par le script
  const roleNames = [ROLES_CFG.staff, ROLES_CFG.bot, ...ROLES_CFG.badges];
  for (const name of roleNames) {
    const r = guild.roles.cache.find(x => x.name === name);
    if (r) {
      await safeDeleteRole(r, "Purge (script roles)");
      await sleep(150);
    }
  }

  log("✅ Purge ciblée terminée.");
}

// Purge totale (dangereuse)
async function purgeAll(guild) {
  log("🧨 Purge TOTALE demandée… (tous canaux/catégories/threads + rôles gérables)");
  await guild.channels.fetch();
  await guild.roles.fetch();

  // 1) supprimer tous les canaux sauf rien (on efface tout : threads, salons, etc.)
  //    ordre: d'abord non-catégories, puis catégories
  const notCats = [...guild.channels.cache.values()].filter(c => c.type !== ChannelType.GuildCategory);
  for (const ch of notCats) { await safeDeleteChannel(ch, "Purge (all)"); await sleep(120); }

  const cats = [...guild.channels.cache.values()].filter(c => c.type === ChannelType.GuildCategory);
  for (const cat of cats) { await safeDeleteChannel(cat, "Purge (all categories)"); await sleep(120); }

  // 2) supprimer tous les rôles gérables
  const roles = [...guild.roles.cache.values()];
  for (const role of roles) {
    await safeDeleteRole(role, "Purge (all roles)");
    await sleep(80);
  }

  log("✅ Purge TOTALE terminée.");
}

// Recrée la structure minimale (rôles -> catégories -> salons -> permissions)
async function setupKanto(guild) {
  log("\n🔧 Recréation de la structure Kanto…");

  await guild.roles.fetch();
  const roleMap = {};
  async function ensureRole(name, color) {
    let r = guild.roles.cache.find(x => x.name === name);
    if (!r) {
      r = await guild.roles.create({ name, color, reason: "Setup Kanto" });
      log(`  ✅ Rôle: ${name}`);
    } else {
      log(`  ℹ️ Rôle existant: ${name}`);
    }
    roleMap[name] = r;
    return r;
  }

  const roleStaff = await ensureRole(ROLES_CFG.staff, 0xFFD166);
  const roleBot   = await ensureRole(ROLES_CFG.bot,   0x118AB2);
  for (const b of ROLES_CFG.badges) { await ensureRole(b, 0xA78BFA); }

  const everyone = guild.roles.everyone;

  // Catégories + salons
  await guild.channels.fetch();
  for (const catCfg of CATEGORIES_CFG) {
    // catégorie
    let category = guild.channels.cache.find(
      c => c.type === ChannelType.GuildCategory && c.name === catCfg.name
    );
    if (!category) {
      category = await guild.channels.create({
        name: catCfg.name,
        type: ChannelType.GuildCategory,
        reason: "Setup Kanto",
      });
      log(`\n📂 Catégorie créée: ${catCfg.name}`);
    } else {
      log(`\n📂 Catégorie existante: ${catCfg.name}`);
    }

    // perms de catégorie
    const catOverwrites = [];
    if (catCfg.visibility === "public") {
      catOverwrites.push({ id: everyone.id, type: OverwriteType.Role,
        allow: allow(PermissionsBitField.Flags.ViewChannel) });
    } else {
      catOverwrites.push({ id: everyone.id, type: OverwriteType.Role,
        deny: deny(PermissionsBitField.Flags.ViewChannel) });
    }
    for (const r of [roleStaff, roleBot]) {
      catOverwrites.push({ id: r.id, type: OverwriteType.Role,
        allow: allow(PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages) });
    }
    await category.edit({ permissionOverwrites: catOverwrites });

    // salons
    for (const chCfg of catCfg.channels) {
      let ch = guild.channels.cache.find(
        x => x.parentId === category.id && x.name === chCfg.name
      );
      if (!ch) {
        ch = await guild.channels.create({
          name: chCfg.name,
          type: chCfg.type,
          topic: chCfg.topic || null,
          parent: category,
          reason: "Setup Kanto",
        });
        log(`  # Salon créé: ${chCfg.name}`);
      } else {
        log(`  # Salon existant: ${chCfg.name}`);
      }

      const overw = [];
      if (catCfg.visibility === "public") {
        overw.push({ id: everyone.id, type: OverwriteType.Role,
          allow: allow(PermissionsBitField.Flags.ViewChannel) });
      } else {
        overw.push({ id: everyone.id, type: OverwriteType.Role,
          deny: deny(PermissionsBitField.Flags.ViewChannel) });
      }

      // lecture seule système
      const readOnly = chCfg.readonly || ["annonces","logs-combat"].includes(chCfg.name);
      if (readOnly) {
        overw.push({ id: everyone.id, type: OverwriteType.Role,
          deny: deny(PermissionsBitField.Flags.SendMessages) });
        for (const r of [roleBot, roleStaff]) {
          overw.push({ id: r.id, type: OverwriteType.Role,
            allow: allow(PermissionsBitField.Flags.SendMessages) });
        }
      }

      // arènes: messages directs off; threads par le bot
      if (chCfg.arena) {
        overw.push({ id: everyone.id, type: OverwriteType.Role,
          deny: deny(PermissionsBitField.Flags.SendMessages) });
        overw.push({ id: roleBot.id, type: OverwriteType.Role,
          allow: allow(
            PermissionsBitField.Flags.SendMessages,
            PermissionsBitField.Flags.CreatePublicThreads,
            PermissionsBitField.Flags.CreatePrivateThreads,
            PermissionsBitField.Flags.SendMessagesInThreads,
            PermissionsBitField.Flags.ManageThreads
          )
        });
        overw.push({ id: roleStaff.id, type: OverwriteType.Role,
          allow: allow(
            PermissionsBitField.Flags.SendMessagesInThreads,
            PermissionsBitField.Flags.ManageThreads
          )
        });
      }

      await ch.permissionOverwrites.set(overw);
      await sleep(80);
    }
  }

  log("\n✅ Structure Kanto recréée (zone-kanto + 8 arènes + système).");
}

client.once("ready", async () => {
  const guild = await client.guilds.fetch(GUILD_ID).catch(() => null);
  if (!guild) {
    console.error("❌ Guild introuvable. Vérifie GUILD_ID et la présence du bot sur le serveur.");
    process.exit(1);
  }
  log(`👋 Connecté en tant que ${client.user.tag} | Serveur: ${guild.name}`);

  // PURGE
  try {
    if ((PURGE_MODE || "script").toLowerCase() === "all") {
      await purgeAll(guild);
    } else {
      await purgeScriptArtifacts(guild);
    }
  } catch (e) {
    warn("⚠️ Erreur pendant la purge:", e);
  }

  // SETUP
  try {
    await setupKanto(guild);
  } catch (e) {
    warn("⚠️ Erreur pendant le setup:", e);
  }

  process.exit(0);
});

client.login(DISCORD_TOKEN);
