import { verifyKey } from "discord-interactions";
import { handleDiscordInteraction } from "../../lib/discord.js";
import { findApp, updateApp } from "../../lib/store.js";

export const config = {
  api: {
    bodyParser: false,
  },
};

async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).end();
  }

  const signature = req.headers["x-signature-ed25519"];
  const timestamp = req.headers["x-signature-timestamp"];
  const publicKey = process.env.DISCORD_PUBLIC_KEY;

  if (!publicKey) {
    return res.status(500).json({ error: "DISCORD_PUBLIC_KEY not configured" });
  }

  const rawBody = await readRawBody(req);
  const isValid = verifyKey(rawBody, signature, timestamp, publicKey);
  if (!isValid) {
    return res.status(401).end("Invalid request signature");
  }

  const interaction = JSON.parse(rawBody.toString("utf8"));
  const response = await handleDiscordInteraction(interaction, { findApp, updateApp });
  return res.status(200).json(response);
}
