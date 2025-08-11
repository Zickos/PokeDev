// src/interactions/buttons/catch.ts
import {
    MessageFlags,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    EmbedBuilder,
    type ButtonInteraction,
} from "discord.js";
import { ensureUser, getInventory, takeItem, setPokedexSeen, setPokedexCaught, addPokemonOwned } from "../../game/store";
import { BALLS, computeCatchChance, getCaptureRate } from "../../game/capture";
import { PokeAPI } from "../../pokeapi";

// Limiteur d'essais: clé = speciesId:spawnId:userId
const attempts = new Map<string, { count: number; expiresAt: number }>();
function keyFor(speciesId: number, spawnId: string, userId: string) {
    return `${speciesId}:${spawnId}:${userId}`;
}
// GC très simple (évite de grossir la map)
function gcAttempts() {
    const now = Date.now();
    for (const [k, v] of attempts) {
        if (v.expiresAt < now) attempts.delete(k);
    }
}

// anti-spam "menu déjà ouvert" : clé = spawnId:userId -> timestamp
const menuOpen = new Map<string, number>();

// "try-catch:species:level:spawnId"
// "try-catch:species:level:spawnId"
export async function handleTryCatchButton(interaction: ButtonInteraction) {
    if (!interaction.inGuild()) {
        return interaction.reply({ content: "Utilise ça dans un serveur.", flags: MessageFlags.Ephemeral });
    }
    const parts = interaction.customId.split(":");
    const speciesId = Number(parts[1] || 0);
    const level = Number(parts[2] || 1);
    const spawnId = String(parts[3] || "0");

    const key = `${spawnId}:${interaction.user.id}`;
    const now = Date.now();
    const last = menuOpen.get(key) || 0;
    // bloque si l'utilisateur ré-ouvre le menu dans les 10s
    if (now - last < 10_000) {
        return interaction.reply({ content: "⏳ Menu déjà ouvert, réessaie dans quelques secondes.", flags: MessageFlags.Ephemeral });
    }
    menuOpen.set(key, now);


    await ensureUser(interaction.user.id, interaction.guildId!);
    await setPokedexSeen(interaction.user.id, speciesId);

    // essais restants
    gcAttempts();
    const k = keyFor(speciesId, spawnId, interaction.user.id);
    const entry = attempts.get(k) || { count: 0, expiresAt: Date.now() + 10 * 60_000 }; // expire dans 10 min
    attempts.set(k, entry);
    const remaining = Math.max(0, 3 - entry.count);

    const inv = await getInventory(interaction.user.id);
    const ownedBalls = inv.filter(x => BALLS[x.item.key] && x.qty > 0).slice(0, 5);
    if (!ownedBalls.length) {
        return interaction.reply({ content: "❌ Tu n'as aucune Poké Ball.", flags: MessageFlags.Ephemeral });
    }

    const captureRate = await getCaptureRate(speciesId);

    const row = new ActionRowBuilder<ButtonBuilder>();
    for (const entryInv of ownedBalls) {
        const key = entryInv.item.key;
        const label = BALLS[key].label;
        const p = BALLS[key].auto ? 1 : computeCatchChance({ captureRate, ballKey: key, level });
        const pct = Math.round(p * 1000) / 10;

        row.addComponents(
            new ButtonBuilder()
                // ⬇️ on garde spawnId pour lier les essais à CE spawn
                .setCustomId(`throw-ball:${key}:${speciesId}:${level}:${spawnId}:${interaction.user.id}`)
                .setLabel(`${label} ×${entryInv.qty} (${pct}%)`)
                .setStyle(key === "master-ball" ? ButtonStyle.Danger : ButtonStyle.Primary)
        );
    }

    return interaction.reply({
        content: `Choisis la balle à lancer — **${remaining} essai(s)** restant(s) pour ce spawn.`,
        components: [row],
        flags: MessageFlags.Ephemeral,
    });
}


// "throw-ball:<ballKey>:<species>:<level>:<spawnId>:<ownerId>"
// "throw-ball:<ballKey>:<species>:<level>:<spawnId>:<ownerId>"
// "throw-ball:<ballKey>:<species>:<level>:<spawnId>:<ownerId>"
export async function handleThrowBallButton(interaction: ButtonInteraction) {
  if (!interaction.inGuild()) {
    return interaction.reply({ content: "Utilise ça dans un serveur.", flags: MessageFlags.Ephemeral });
  }
  const [_, ballKey, speciesStr, levelStr, spawnId, ownerId] = interaction.customId.split(":");
  const speciesId = Number(speciesStr);
  const level = Number(levelStr);

  if (ownerId !== interaction.user.id) {
    return interaction.reply({ content: "❌ Seul l'auteur de la tentative peut lancer la balle.", flags: MessageFlags.Ephemeral });
  }

  const ball = BALLS[ballKey];
  if (!ball) {
    return interaction.reply({ content: "❌ Balle inconnue.", flags: MessageFlags.Ephemeral });
  }

  // ===== Limiteur d'essais =====
  gcAttempts();
  const k = keyFor(speciesId, spawnId, interaction.user.id);
  const entry = attempts.get(k) || { count: 0, expiresAt: Date.now() + 10 * 60_000 };
  if (entry.count >= 3) {
    return interaction.reply({ content: "⛔ Tu as utilisé tes **3 essais** pour ce Pokémon.", flags: MessageFlags.Ephemeral });
  }
  entry.count += 1;
  attempts.set(k, entry);
  const remainingAfter = Math.max(0, 3 - entry.count);

  // Débiter 1 balle
  try { await takeItem(interaction.user.id, ballKey, 1); }
  catch { return interaction.reply({ content: `❌ Tu n'as pas de ${BALLS[ballKey].label}.`, flags: MessageFlags.Ephemeral }); }

  // Proba
  let success = false;
  if (ball.auto) success = true;
  else {
    const captureRate = await getCaptureRate(speciesId);
    const p = computeCatchChance({ captureRate, ballKey, level });
    success = Math.random() < p;
  }

  // ===== Rafraîchir le menu avec quantités à jour =====
  // Si succès OU plus d'essais restants -> on remplace les boutons par un bouton désactivé
  if (success || remainingAfter === 0) {
    const disabledRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId("ended")
        .setLabel(success ? "🎉 Capturé !" : "⛔ Plus d'essais")
        .setStyle(success ? ButtonStyle.Success : ButtonStyle.Secondary)
        .setDisabled(true)
    );

    await interaction.update({
      content: success
        ? "🎉 Félicitations !"
        : "⛔ Plus d'essais pour ce spawn.",
      components: [disabledRow],
    });
  } else {
    // Recalcule l'inventaire pour refléter les nouvelles quantités
    const invAfter = await getInventory(interaction.user.id);
    const ownedBallsAfter = invAfter.filter(x => BALLS[x.item.key] && x.qty > 0).slice(0, 5);

    if (ownedBallsAfter.length === 0) {
      const disabledRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId("no-balls").setLabel("Aucune balle restante").setStyle(ButtonStyle.Secondary).setDisabled(true)
      );
      await interaction.update({
        content: `Inventaire vide. Il te reste **${remainingAfter}** essai(s), mais aucune balle.`,
        components: [disabledRow],
      });
    } else {
      const captureRate = await getCaptureRate(speciesId);
      const row = new ActionRowBuilder<ButtonBuilder>();
      for (const entryInv of ownedBallsAfter) {
        const key = entryInv.item.key;
        const label = BALLS[key].label;
        const p = BALLS[key].auto ? 1 : computeCatchChance({ captureRate, ballKey: key, level });
        const pct = Math.round(p * 1000) / 10;

        row.addComponents(
          new ButtonBuilder()
            .setCustomId(`throw-ball:${key}:${speciesId}:${level}:${spawnId}:${interaction.user.id}`)
            .setLabel(`${label} ×${entryInv.qty} (${pct}%)`)
            .setStyle(key === "master-ball" ? ButtonStyle.Danger : ButtonStyle.Primary)
        );
      }

      await interaction.update({
        content: `Choisis la balle à lancer — **${remainingAfter}** essai(s) restant(s) pour ce spawn.`,
        components: [row],
      });
    }
  }

  // ===== Message de résultat (séparé) =====
  if (!success) {
    return interaction.followUp({
      content: `Le Pokémon s'est libéré de la **${BALLS[ballKey].label}**...`,
      flags: MessageFlags.Ephemeral,
    });
  }

  // Succès -> reset compteur pour ce spawn (facultatif)
  attempts.delete(k);

  await setPokedexCaught(interaction.user.id, speciesId);
  await addPokemonOwned(interaction.user.id, speciesId, level);

  const pkm = await PokeAPI.pokemon(speciesId);
  const sprite =
    pkm.sprites?.front_default ??
    pkm.sprites?.other?.["official-artwork"]?.front_default ??
    pkm.sprites?.other?.home?.front_default ?? null;

  return interaction.followUp({
    embeds: [{
      title: "🎉 Capturé !",
      description: `Tu as capturé **${pkm.name}** (niv ${level}) avec une **${BALLS[ballKey].label}**.`,
      thumbnail: sprite ? { url: sprite } : undefined
    }],
    flags: MessageFlags.Ephemeral,
  });
}


