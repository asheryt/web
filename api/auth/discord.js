import { getBaseUrl } from "../../lib/store.js";

export default function handler(_req, res) {
  const clientId = process.env.DISCORD_CLIENT_ID;
  if (!clientId) {
    return res.status(503).send("Discord OAuth is not configured.");
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${getBaseUrl()}/auth/discord/callback`,
    response_type: "code",
    scope: "identify",
    prompt: "consent",
  });

  return res.redirect(302, `https://discord.com/api/oauth2/authorize?${params}`);
}
