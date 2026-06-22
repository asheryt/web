import {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  REST,
  Routes,
} from "discord.js";

const REJECTION_REASONS = [
  { id: "inconsistent", label: "inconsistent" },
  { id: "low_quality", label: "low quality videos (skull edits for ex)" },
  { id: "just_started", label: "just started" },
  { id: "slop", label: "slop" },
  { id: "not_scalable", label: "not scalable" },
];

const CAT_KISS_EMOJI = "<a:CatKiss:1490049325353537637>";

const statusMeta = {
  processing: { color: 0xff486c, label: "Pending review", emoji: "⏳" },
  approved: { color: 0x57f2a5, label: "Approved", emoji: "✅" },
  denied: { color: 0xff486c, label: "Rejected", emoji: "❌" },
};

function acceptanceBracket(yppStatus) {
  const ranges = {
    "No YPP": "1-2",
    "3 mil engaged // 3K+ watch hours": "2-3",
    "10 mil engaged // 4K+ watch hours": "3-5",
  };
  return ranges[yppStatus] || "1-2";
}

function orDash(value) {
  const text = String(value || "").trim();
  return text || "not provided";
}

function buildApplicationEmbed(app) {
  const p = app.payload || {};
  const isBusiness = app.kind === "businesses";

  if (isBusiness) {
    return new EmbedBuilder()
      .setColor(0xff486c)
      .setTitle("New Business Application")
      .addFields(
        { name: "Discord", value: p.discord_user || app.discordUser, inline: true },
        { name: "Timezone", value: orDash(p.timezone), inline: true },
        { name: "Application ID", value: `\`${app.id}\``, inline: false },
        { name: "Brand social", value: orDash(p.brand_social), inline: true },
        { name: "Other socials", value: orDash(p.other_socials), inline: true },
        { name: "Website", value: orDash(p.website_url), inline: false },
        { name: "Monthly revenue", value: orDash(p.monthly_revenue), inline: true },
        { name: "Revenue goal", value: orDash(p.revenue_goal), inline: true },
        { name: "Marketing budget", value: orDash(p.marketing_budget), inline: true },
        { name: "Found Asher via", value: orDash(p.referral_source), inline: false },
        { name: "Contact", value: `${orDash(p.first_name)} ${orDash(p.last_name)} · ${orDash(p.contact_email)}`, inline: false },
        { name: "Brand correlation", value: orDash(p.brand_correlation), inline: false },
        { name: "Additional info", value: orDash(p.additional_info), inline: false },
      )
      .setFooter({ text: "asherscales application" })
      .setTimestamp(new Date(app.createdAt));
  }

  return new EmbedBuilder()
    .setColor(0xff486c)
    .setTitle("New Creator Application")
    .addFields(
      { name: "Discord", value: p.discord_user || app.discordUser, inline: true },
      { name: "Timezone", value: orDash(p.timezone), inline: true },
      { name: "Application ID", value: `\`${app.id}\``, inline: false },
      { name: "Channel", value: orDash(p.channel_url), inline: false },
      { name: "TikTok", value: orDash(p.tiktok_url), inline: true },
      { name: "Instagram", value: orDash(p.instagram_url), inline: true },
      { name: "Monthly views", value: orDash(p.monthly_views), inline: true },
      { name: "Monetization", value: orDash(p.ypp_status), inline: true },
      { name: "Revenue average", value: orDash(p.monthly_revenue), inline: true },
      { name: "Niche", value: orDash(p.niche), inline: false },
      { name: "Accepting this month", value: acceptanceBracket(p.ypp_status), inline: true },
      { name: "Stats access", value: p.review_access_confirm ? "confirmed" : "not confirmed", inline: true },
      { name: "Different from other applicants", value: orDash(p.difference), inline: false },
    )
    .setFooter({ text: "asherscales application" })
    .setTimestamp(new Date(app.createdAt));
}

function buildLinkButtons(app) {
  const p = app.payload || {};
  const rows = [];
  const links = [];

  if (p.channel_url) {
    links.push(new ButtonBuilder().setLabel("Open Channel").setStyle(ButtonStyle.Link).setURL(p.channel_url));
  }
  if (p.tiktok_url) {
    links.push(new ButtonBuilder().setLabel("TikTok").setStyle(ButtonStyle.Link).setURL(p.tiktok_url));
  }
  if (p.instagram_url) {
    links.push(new ButtonBuilder().setLabel("Instagram").setStyle(ButtonStyle.Link).setURL(p.instagram_url));
  }
  if (app.discordId) {
    links.push(
      new ButtonBuilder().setLabel("Discord Profile").setStyle(ButtonStyle.Link).setURL(`https://discord.com/users/${app.discordId}`),
    );
  }

  for (let i = 0; i < links.length; i += 5) {
    rows.push(new ActionRowBuilder().addComponents(links.slice(i, i + 5)));
  }

  return rows;
}

function buildReviewButtons(app) {
  if (app.status !== "processing") return [];

  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`app_approve_${app.id}`).setLabel("Approved").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId(`app_deny_${app.id}`).setLabel("Rejected").setStyle(ButtonStyle.Danger),
    ),
  ];
}

function formatReasonsList(selectedIds) {
  const selected = new Set(selectedIds);
  return REJECTION_REASONS.map((reason) => {
    if (selected.has(reason.id)) {
      return `- **__${reason.label}__**`;
    }
    return `- ${reason.label}`;
  }).join("\n");
}

function approvalMessage(discordId) {
  return `<@${discordId}> Congratulations! You've been accepted to scale with Asher. Add Asher and DM him for more info.`;
}

function rejectionMessage(discordId, selectedReasonIds) {
  return [
    `<@${discordId}>, this message is regarding your application. Your application hasn't been approved. Try again in a little. ${CAT_KISS_EMOJI}`,
    "",
    "## Following potential reasons:",
    formatReasonsList(selectedReasonIds),
  ].join("\n");
}

export function createDiscordBot({ token, applicationsChannelId, resultsChannelId, findApp, updateApp }) {
  if (!token || !applicationsChannelId) {
    return {
      client: null,
      ready: false,
      async postApplication() {
        return null;
      },
    };
  }

  const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages] });

  async function postApplicationToDiscord(app) {
    const channel = await client.channels.fetch(applicationsChannelId);
    if (!channel?.isTextBased()) return null;

    const embed = buildApplicationEmbed(app);
    const components = [...buildLinkButtons(app), ...buildReviewButtons(app)];
    const message = await channel.send({ embeds: [embed], components });
    return message.id;
  }

  async function refreshReviewMessage(app) {
    if (!app.discordMessageId) return;
    const channel = await client.channels.fetch(applicationsChannelId);
    if (!channel?.isTextBased()) return;

    const message = await channel.messages.fetch(app.discordMessageId);
    const embed = buildApplicationEmbed(app);
    const meta = statusMeta[app.status] || statusMeta.processing;

    embed.setColor(meta.color);
    embed.addFields({ name: "Review status", value: `${meta.emoji} ${meta.label}`, inline: false });

    if (app.rejectionReasons?.length) {
      embed.addFields({
        name: "Rejection reasons",
        value: app.rejectionReasons.map((id) => REJECTION_REASONS.find((r) => r.id === id)?.label || id).join(", "),
        inline: false,
      });
    }

    await message.edit({
      embeds: [embed],
      components: app.status === "processing" ? [...buildLinkButtons(app), ...buildReviewButtons(app)] : buildLinkButtons(app),
    });
  }

  async function postResultMessage(content, discordId) {
    if (!resultsChannelId) {
      console.warn("DISCORD_RESULTS_CHANNEL_ID not set — skipping results channel post");
      return;
    }
    const channel = await client.channels.fetch(resultsChannelId);
    if (!channel?.isTextBased()) return;
    await channel.send({
      content,
      allowedMentions: { users: [discordId] },
    });
  }

  async function dmApplicant(discordId, content) {
    try {
      const user = await client.users.fetch(discordId);
      await user.send({ content, allowedMentions: { parse: ["users"] } });
    } catch (error) {
      console.warn(`Could not DM user ${discordId}:`, error.message);
    }
  }

  async function handleApprove(interaction, appId) {
    const app = findApp(appId);
    if (!app) {
      await interaction.reply({ content: "Application not found.", ephemeral: true });
      return;
    }
    if (app.status !== "processing") {
      await interaction.reply({ content: `Already marked as **${app.status}**.`, ephemeral: true });
      return;
    }

    const updated = updateApp(appId, {
      status: "approved",
      reviewedBy: interaction.user.tag,
      rejectionReasons: [],
    });

    const message = approvalMessage(updated.discordId);
    await postResultMessage(message, updated.discordId);
    await dmApplicant(updated.discordId, message);
    await refreshReviewMessage(updated);

    await interaction.reply({ content: `✅ Approved \`${appId}\` — pinged in results channel + DM sent.`, ephemeral: true });
  }

  function buildDenySelectRow(appId) {
    return new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId(`app_deny_reasons_${appId}`)
        .setPlaceholder("Select one or more rejection reasons")
        .setMinValues(1)
        .setMaxValues(REJECTION_REASONS.length)
        .addOptions(
          REJECTION_REASONS.map((reason) => ({
            label: reason.label.slice(0, 100),
            value: reason.id,
          })),
        ),
    );
  }

  async function handleDenyPrompt(interaction, appId) {
    const app = findApp(appId);
    if (!app) {
      await interaction.reply({ content: "Application not found.", ephemeral: true });
      return;
    }
    if (app.status !== "processing") {
      await interaction.reply({ content: `Already marked as **${app.status}**.`, ephemeral: true });
      return;
    }

    await interaction.reply({
      content: "**Select rejection reason(s)** for this application (multi-select):",
      components: [buildDenySelectRow(appId)],
      ephemeral: true,
    });
  }

  async function handleDenyConfirm(interaction, appId, selectedReasonIds) {
    const app = findApp(appId);
    if (!app) {
      await interaction.update({ content: "Application not found.", components: [] });
      return;
    }
    if (app.status !== "processing") {
      await interaction.update({ content: `Already marked as **${app.status}**.`, components: [] });
      return;
    }

    const updated = updateApp(appId, {
      status: "denied",
      reviewedBy: interaction.user.tag,
      rejectionReasons: selectedReasonIds,
    });

    const message = rejectionMessage(updated.discordId, selectedReasonIds);
    await postResultMessage(message, updated.discordId);
    await dmApplicant(updated.discordId, message);
    await refreshReviewMessage(updated);

    await interaction.update({
      content: `❌ Rejected \`${appId}\` — posted in results channel + DM sent.`,
      components: [],
    });
  }

  client.on("interactionCreate", async (interaction) => {
    try {
      if (interaction.isButton()) {
        const approveMatch = interaction.customId.match(/^app_approve_(.+)$/);
        if (approveMatch) {
          await handleApprove(interaction, approveMatch[1]);
          return;
        }

        const denyMatch = interaction.customId.match(/^app_deny_(.+)$/);
        if (denyMatch) {
          await handleDenyPrompt(interaction, denyMatch[1]);
          return;
        }
      }

      if (interaction.isStringSelectMenu()) {
        const reasonsMatch = interaction.customId.match(/^app_deny_reasons_(.+)$/);
        if (reasonsMatch) {
          await handleDenyConfirm(interaction, reasonsMatch[1], interaction.values);
          return;
        }
      }

      if (interaction.isChatInputCommand() && interaction.commandName === "application-status") {
        const app = findApp(interaction.options.getString("id", true));
        if (!app) {
          await interaction.reply({ content: "Application not found.", ephemeral: true });
          return;
        }
        const meta = statusMeta[app.status] || statusMeta.processing;
        await interaction.reply({
          content: `${meta.emoji} \`${app.id}\` — **${meta.label}** (${app.kind})`,
          ephemeral: true,
        });
      }
    } catch (error) {
      console.error("Discord interaction error:", error);
      const payload = { content: `Error: ${error.message}`, ephemeral: true, components: [] };
      if (interaction.deferred || interaction.replied) {
        await interaction.followUp(payload).catch(() => {});
      } else {
        await interaction.reply(payload).catch(() => {});
      }
    }
  });

  async function start() {
    await client.login(token);

    const rest = new REST({ version: "10" }).setToken(token);
    await rest.put(Routes.applicationCommands(client.user.id), {
      body: [
        {
          name: "application-status",
          description: "Check an application status by ID",
          options: [{ name: "id", description: "Application ID", type: 3, required: true }],
        },
      ],
    });

    console.log("Discord bot connected");
  }

  return {
    client,
    ready: true,
    start,
    postApplicationToDiscord,
  };
}
