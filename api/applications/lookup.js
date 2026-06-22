import { loadApps } from "../../lib/store.js";

const labels = {
  processing: "Processing application",
  approved: "Approved",
  denied: "Rejected",
};
const emojis = { processing: "⏳", approved: "✅", denied: "❌" };

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }

  const discordId = req.query.discord_id;
  if (!discordId) {
    return res.status(400).json({ ok: false, message: "discord_id required" });
  }

  const data = await loadApps();
  const latest = data.applications.find((app) => app.discordId === String(discordId));
  if (!latest) {
    return res.status(200).json({ ok: true, status: null });
  }

  return res.status(200).json({
    ok: true,
    id: latest.id,
    status: latest.status,
    label: labels[latest.status] || "Processing application",
    emoji: emojis[latest.status] || "⏳",
  });
}
