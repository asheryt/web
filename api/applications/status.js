import { findApp } from "../../lib/store.js";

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

  const id = req.query.id;
  if (!id) {
    return res.status(400).json({ ok: false, message: "id required" });
  }

  const application = await findApp(String(id));
  if (!application) {
    return res.status(404).json({ ok: false, message: "Not found" });
  }

  return res.status(200).json({
    ok: true,
    id: application.id,
    status: application.status,
    label: labels[application.status] || "Processing application",
    emoji: emojis[application.status] || "⏳",
  });
}
