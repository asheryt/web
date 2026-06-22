import { getBaseUrl } from "../../../lib/store.js";

function oauthResultHtml(payload) {
  return `<!doctype html><html><body><script>
    window.opener?.postMessage({ type: "asherscales-discord-oauth", ...${JSON.stringify(payload)} }, window.location.origin);
    window.close();
  </script><p>You can close this window.</p></body></html>`;
}

export default async function handler(req, res) {
  const { code } = req.query;
  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;

  if (!code || !clientId || !clientSecret) {
    return res.status(400).send(oauthResultHtml({ ok: false, message: "OAuth misconfigured." }));
  }

  try {
    const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "authorization_code",
        code: String(code),
        redirect_uri: `${getBaseUrl()}/auth/discord/callback`,
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) throw new Error("Token exchange failed");

    const userRes = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const user = await userRes.json();

    return res.status(200).send(
      oauthResultHtml({
        ok: true,
        user: {
          id: user.id,
          username: user.global_name || user.username,
          avatar: user.avatar || "",
        },
      }),
    );
  } catch (error) {
    return res.status(400).send(oauthResultHtml({ ok: false, message: error.message }));
  }
}
