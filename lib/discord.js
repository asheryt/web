export const REJECTION_REASONS = [
  { id: "inconsistent", label: "inconsistent" },
  { id: "low_quality", label: "low quality videos (skull edits for ex)" },
  { id: "just_started", label: "just started" },
  { id: "slop", label: "slop" },
  { id: "not_scalable", label: "not scalable" },
];

const CAT_KISS_EMOJI = "<a:CatKiss:1490049325353537637>";
const DISCORD_API = "https://discord.com/api/v10";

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

export function buildApplicationEmbed(app) {
  const p = app.payload || {};
  const isBusiness = app.kind === "businesses";
  const base = {
    color: 0xff486c,
    footer: { text: "asherscales application" },
    timestamp: app.createdAt,
  };

  if (isBusiness) {
    return {
      ...base,
      title: "New Business Application",
      fields: [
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
      ],
    };
  }

  return {
    ...base,
    title: "New Creator Application",
    fields: [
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
    ],
  };
}

function linkButton(label, url) {
  return { type: 2, style: 5, label, url };
}

function button(customId, label, style) {
  return { type: 2, style, label, custom_id: customId };
}

export function buildMessageComponents(app) {
  const p = app.payload || {};
  const links = [];
  if (p.channel_url) links.push(linkButton("Open Channel", p.channel_url));
  if (p.tiktok_url) links.push(linkButton("TikTok", p.tiktok_url));
  if (p.instagram_url) links.push(linkButton("Instagram", p.instagram_url));
  if (app.discordId) links.push(linkButton("Discord Profile", `https://discord.com/users/${app.discordId}`));

  const rows = [];
  for (let i = 0; i < links.length; i += 5) {
    rows.push({ type: 1, components: links.slice(i, i + 5) });
  }

  if (app.status === "processing") {
    rows.push({
      type: 1,
      components: [
        button(`app_approve_${app.id}`, "Approved", 3),
        button(`app_deny_${app.id}`, "Rejected", 4),
      ],
    });
  }

  return rows;
}

function formatReasonsList(selectedIds) {
  const selected = new Set(selectedIds);
  return REJECTION_REASONS.map((reason) =>
    selected.has(reason.id) ? `- **__${reason.label}__**` : `- ${reason.label}`,
  ).join("\n");
}

export function approvalMessage(discordId) {
  return `<@${discordId}> Congratulations! You've been accepted to scale with Asher. Add Asher and DM him for more info.`;
}

export function rejectionMessage(discordId, selectedReasonIds) {
  return [
    `<@${discordId}>, this message is regarding your application. Your application hasn't been approved. Try again in a little. ${CAT_KISS_EMOJI}`,
    "",
    "## Following potential reasons:",
    formatReasonsList(selectedReasonIds),
  ].join("\n");
}

async function discordFetch(path, options = {}) {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) throw new Error("DISCORD_BOT_TOKEN is not set");

  const response = await fetch(`${DISCORD_API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bot ${token}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Discord API ${response.status}: ${text}`);
  }

  return response.status === 204 ? null : response.json();
}

export async function postApplicationToDiscord(app) {
  const channelId = process.env.DISCORD_APPLICATIONS_CHANNEL_ID;
  if (!channelId) return null;

  const payload = {
    embeds: [buildApplicationEmbed(app)],
    components: buildMessageComponents(app),
  };

  const message = await discordFetch(`/channels/${channelId}/messages`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return message?.id || null;
}

export async function refreshReviewMessage(app) {
  const channelId = process.env.DISCORD_APPLICATIONS_CHANNEL_ID;
  if (!channelId || !app.discordMessageId) return;

  const embed = buildApplicationEmbed(app);
  const statusMeta = {
    processing: { emoji: "⏳", label: "Pending review" },
    approved: { emoji: "✅", label: "Approved" },
    denied: { emoji: "❌", label: "Rejected" },
  };
  const meta = statusMeta[app.status] || statusMeta.processing;

  embed.fields.push({ name: "Review status", value: `${meta.emoji} ${meta.label}`, inline: false });
  if (app.rejectionReasons?.length) {
    embed.fields.push({
      name: "Rejection reasons",
      value: app.rejectionReasons
        .map((id) => REJECTION_REASONS.find((r) => r.id === id)?.label || id)
        .join(", "),
      inline: false,
    });
  }

  await discordFetch(`/channels/${channelId}/messages/${app.discordMessageId}`, {
    method: "PATCH",
    body: JSON.stringify({
      embeds: [embed],
      components: app.status === "processing" ? buildMessageComponents(app) : buildMessageComponents({ ...app, status: "done" }),
    }),
  });
}

export async function postResultMessage(content, discordId) {
  const channelId = process.env.DISCORD_RESULTS_CHANNEL_ID;
  if (!channelId) return;

  await discordFetch(`/channels/${channelId}/messages`, {
    method: "POST",
    body: JSON.stringify({
      content,
      allowed_mentions: { users: [discordId] },
    }),
  });
}

export async function dmApplicant(discordId, content) {
  try {
    const dm = await discordFetch("/users/@me/channels", {
      method: "POST",
      body: JSON.stringify({ recipient_id: discordId }),
    });
    await discordFetch(`/channels/${dm.id}/messages`, {
      method: "POST",
      body: JSON.stringify({ content, allowed_mentions: { parse: ["users"] } }),
    });
  } catch (error) {
    console.warn(`Could not DM ${discordId}:`, error.message);
  }
}

function denySelectRow(appId) {
  return {
    type: 1,
    components: [
      {
        type: 3,
        custom_id: `app_deny_reasons_${appId}`,
        placeholder: "Select one or more rejection reasons",
        min_values: 1,
        max_values: REJECTION_REASONS.length,
        options: REJECTION_REASONS.map((reason) => ({
          label: reason.label.slice(0, 100),
          value: reason.id,
        })),
      },
    ],
  };
}

function ephemeral(content, components = []) {
  return {
    type: 4,
    data: { content, flags: 64, components },
  };
}

function messageResponse(content, components = []) {
  return {
    type: 4,
    data: { content, components },
  };
}

function updateResponse(content, components = []) {
  return {
    type: 7,
    data: { content, components },
  };
}

export async function handleDiscordInteraction(interaction, { findApp, updateApp }) {
  if (interaction.type === 1) {
    return { type: 1 };
  }

  if (interaction.type === 3) {
    const customId = interaction.data?.custom_id || "";

    const approveMatch = customId.match(/^app_approve_(.+)$/);
    if (approveMatch) {
      const appId = approveMatch[1];
      const app = await findApp(appId);
      if (!app) return ephemeral("Application not found.");
      if (app.status !== "processing") return ephemeral(`Already marked as **${app.status}**.`);

      const updated = await updateApp(appId, {
        status: "approved",
        reviewedBy: interaction.member?.user?.username || "staff",
        rejectionReasons: [],
      });

      const message = approvalMessage(updated.discordId);
      await postResultMessage(message, updated.discordId);
      await dmApplicant(updated.discordId, message);
      await refreshReviewMessage(updated);

      return ephemeral(`✅ Approved \`${appId}\` — pinged in results channel + DM sent.`);
    }

    const denyMatch = customId.match(/^app_deny_(.+)$/);
    if (denyMatch) {
      const appId = denyMatch[1];
      const app = await findApp(appId);
      if (!app) return ephemeral("Application not found.");
      if (app.status !== "processing") return ephemeral(`Already marked as **${app.status}**.`);

      return ephemeral("**Select rejection reason(s)** for this application (multi-select):", [denySelectRow(appId)]);
    }

    const reasonsMatch = customId.match(/^app_deny_reasons_(.+)$/);
    if (reasonsMatch) {
      const appId = reasonsMatch[1];
      const selected = interaction.data?.values || [];
      const app = await findApp(appId);
      if (!app) return updateResponse("Application not found.");
      if (app.status !== "processing") return updateResponse(`Already marked as **${app.status}**.`);

      const updated = await updateApp(appId, {
        status: "denied",
        reviewedBy: interaction.member?.user?.username || "staff",
        rejectionReasons: selected,
      });

      const message = rejectionMessage(updated.discordId, selected);
      await postResultMessage(message, updated.discordId);
      await dmApplicant(updated.discordId, message);
      await refreshReviewMessage(updated);

      return updateResponse(`❌ Rejected \`${appId}\` — posted in results channel + DM sent.`);
    }
  }

  return ephemeral("Unknown interaction.");
}
