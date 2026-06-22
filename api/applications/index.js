import { createApp, findApp, updateApp } from "../../lib/store.js";
import { postApplicationToDiscord } from "../../lib/discord.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }

  try {
    const fields = req.body || {};

    if (fields.company_site) {
      return res.status(400).json({ ok: false, message: "Rejected." });
    }

    const discordId = fields.discord_id;
    const discordUser = fields.discord_user;
    if (!discordId || !discordUser) {
      return res.status(400).json({ ok: false, message: "Connect Discord before sending." });
    }

    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const application = {
      id,
      kind: fields.kind || "creators",
      discordId,
      discordUser,
      payload: fields,
      status: "processing",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      discordMessageId: null,
      rejectionReasons: [],
    };

    await createApp(application);

    try {
      const messageId = await postApplicationToDiscord(application);
      if (messageId) {
        await updateApp(id, { discordMessageId: messageId });
      }
    } catch (discordError) {
      console.error("Discord post failed:", discordError);
    }

    return res.status(200).json({
      ok: true,
      id,
      status: "processing",
      message: "Application submitted — review is live in #applications.",
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: error.message });
  }
}
