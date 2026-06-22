import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createDiscordBot } from "./discord-bot.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const dataFile = path.join(__dirname, "applications.json");

const {
  PORT = 3000,
  BASE_URL = `http://localhost:${PORT}`,
  DISCORD_CLIENT_ID,
  DISCORD_CLIENT_SECRET,
  DISCORD_BOT_TOKEN,
  DISCORD_APPLICATIONS_CHANNEL_ID,
  DISCORD_RESULTS_CHANNEL_ID = "1447746335770935440",
} = process.env;

function loadApps() {
  try {
    return JSON.parse(fs.readFileSync(dataFile, "utf8"));
  } catch {
    return { applications: [] };
  }
}

function saveApps(data) {
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

function findApp(id) {
  return loadApps().applications.find((app) => app.id === id);
}

function updateApp(id, patch) {
  const data = loadApps();
  const index = data.applications.findIndex((app) => app.id === id);
  if (index === -1) return null;
  data.applications[index] = { ...data.applications[index], ...patch, updatedAt: new Date().toISOString() };
  saveApps(data);
  return data.applications[index];
}

const discordBot = createDiscordBot({
  token: DISCORD_BOT_TOKEN,
  applicationsChannelId: DISCORD_APPLICATIONS_CHANNEL_ID,
  resultsChannelId: DISCORD_RESULTS_CHANNEL_ID,
  findApp,
  updateApp,
});

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/api/metrics", async (_req, res) => {
  try {
    const response = await fetch("https://ashercreates.cc/api/metrics", { cache: "no-store" });
    const data = await response.json();
    res.json(data);
  } catch {
    res.status(502).json({ error: "metrics unavailable" });
  }
});

app.get("/auth/discord", (req, res) => {
  if (!DISCORD_CLIENT_ID) {
    return res.status(503).send("Discord OAuth is not configured.");
  }
  const params = new URLSearchParams({
    client_id: DISCORD_CLIENT_ID,
    redirect_uri: `${BASE_URL}/auth/discord/callback`,
    response_type: "code",
    scope: "identify",
    prompt: "consent",
  });
  res.redirect(`https://discord.com/api/oauth2/authorize?${params}`);
});

app.get("/auth/discord/callback", async (req, res) => {
  const { code } = req.query;
  if (!code || !DISCORD_CLIENT_ID || !DISCORD_CLIENT_SECRET) {
    return res.status(400).send(oauthResultHtml({ ok: false, message: "OAuth misconfigured." }));
  }

  try {
    const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: DISCORD_CLIENT_ID,
        client_secret: DISCORD_CLIENT_SECRET,
        grant_type: "authorization_code",
        code: String(code),
        redirect_uri: `${BASE_URL}/auth/discord/callback`,
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) throw new Error("Token exchange failed");

    const userRes = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const user = await userRes.json();

    res.send(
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
    res.send(oauthResultHtml({ ok: false, message: error.message }));
  }
});

function oauthResultHtml(payload) {
  return `<!doctype html><html><body><script>
    window.opener?.postMessage({ type: "asherscales-discord-oauth", ...${JSON.stringify(payload)} }, window.location.origin);
    window.close();
  </script><p>You can close this window.</p></body></html>`;
}

app.post("/api/applications", async (req, res) => {
  try {
    const fields = req.body || {};

    if (fields.company_site) {
      return res.json({ ok: false, message: "Rejected." });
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

    const data = loadApps();
    data.applications.unshift(application);
    saveApps(data);

    if (discordBot.ready) {
      application.discordMessageId = await discordBot.postApplicationToDiscord(application);
      updateApp(id, { discordMessageId: application.discordMessageId });
    }

    res.json({
      ok: true,
      id,
      status: "processing",
      message: "Application submitted — review is live in #applications.",
    });
  } catch (error) {
    res.status(500).json({ ok: false, message: error.message });
  }
});

app.get("/api/applications/:id/status", (req, res) => {
  const application = findApp(req.params.id);
  if (!application) return res.status(404).json({ ok: false, message: "Not found" });

  const labels = {
    processing: "Processing application",
    approved: "Approved",
    denied: "Rejected",
  };
  const emojis = { processing: "⏳", approved: "✅", denied: "❌" };

  res.json({
    ok: true,
    id: application.id,
    status: application.status,
    label: labels[application.status] || "Processing application",
    emoji: emojis[application.status] || "⏳",
  });
});

app.get("/api/applications/status", (req, res) => {
  const discordId = req.query.discord_id;
  if (!discordId) return res.status(400).json({ ok: false, message: "discord_id required" });
  const latest = loadApps().applications.find((app) => app.discordId === String(discordId));
  if (!latest) return res.json({ ok: true, status: null });

  const labels = { processing: "Processing application", approved: "Approved", denied: "Rejected" };
  const emojis = { processing: "⏳", approved: "✅", denied: "❌" };

  res.json({
    ok: true,
    id: latest.id,
    status: latest.status,
    label: labels[latest.status] || "Processing application",
    emoji: emojis[latest.status] || "⏳",
  });
});

app.use(express.static(root));

app.listen(PORT, async () => {
  console.log(`asherscales running at ${BASE_URL}`);
  if (discordBot.ready) {
    await discordBot.start();
  } else {
    console.warn("Discord bot disabled — set DISCORD_BOT_TOKEN and DISCORD_APPLICATIONS_CHANNEL_ID in .env");
  }
});
