// src/interactions/router.ts
import {
  type Interaction,
  type RepliableInteraction,
  ComponentType,
  MessageFlags,
  StringSelectMenuInteraction,
  ButtonInteraction,
} from "discord.js";

import { handlePickGenButton, handleStarterSelect } from "./starters/select-by-gen";
import { handleTryCatchButton, handleThrowBallButton } from "./buttons/catch";

export async function onInteraction(interaction: Interaction) {
  try {
    // ----- Boutons -----
    if (interaction.isButton()) {
      const btn = interaction as ButtonInteraction;
      const id = btn.customId;

      if (id.startsWith("pick-gen:"))   return handlePickGenButton(btn);
      if (id.startsWith("try-catch:"))  return handleTryCatchButton(btn);
      if (id.startsWith("throw-ball:")) return handleThrowBallButton(btn);
      return;
    }

    // ----- Menus déroulants (StringSelect) -----
    if (interaction.isMessageComponent() && interaction.componentType === ComponentType.StringSelect) {
      const menu = interaction as StringSelectMenuInteraction;

      if (menu.customId.startsWith("starter-select:")) {
        return handleStarterSelect(menu);
      }
      return;
    }

    // (optionnel) slash commands ici...

  } catch (e) {
    console.error("interaction error:", (e as any)?.message || e);
    if (interaction.isRepliable()) {
      const i = interaction as RepliableInteraction;
      if (!i.replied && !i.deferred) {
        await i.reply({ content: "❌ Erreur d'interaction.", flags: MessageFlags.Ephemeral });
      }
    }
  }
}
