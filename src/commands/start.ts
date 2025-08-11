import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  MessageFlags,
} from "discord.js";
import { getOrCreateUser, hasStarted } from "../game/store";

export const data = new SlashCommandBuilder()
  .setName("start")
  .setDescription("Créer ton profil joueur et choisir un starter");

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  await getOrCreateUser(interaction.user.id, interaction.guildId!);

  if (await hasStarted(interaction.user.id)) {
    return interaction.editReply("Tu as déjà un profil et un Pokémon. 👌");
  }

  // Menu de sélection: Bulbizarre(1), Salamèche(4), Carapuce(7)
  const select = new StringSelectMenuBuilder()
    .setCustomId("starter-select")
    .setPlaceholder("Choisis ton starter")
    .addOptions(
      { label: "Bulbizarre", description: "Plante/Poison", value: "1" },
      { label: "Salamèche", description: "Feu", value: "4" },
      { label: "Carapuce", description: "Eau", value: "7" },
    );

  const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select);

  await interaction.editReply({
    content: "Bienvenue ! Choisis ton starter ci-dessous :",
    components: [row],
  });
}
