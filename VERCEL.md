# Deploy to Vercel + custom domain

## Before you start

You need:
- A [Vercel](https://vercel.com) account (free)
- Your domain (e.g. `ashercreates.cc`) — DNS access to add records
- Discord app already created (you have Client ID `1518698291926405374`)

---

## Step 1 — Push code to GitHub

1. Create a repo on https://github.com/new
2. In PowerShell:

```powershell
cd c:\Users\gaher\exampleproj
git init
git add .
git commit -m "Initial asherscales site"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

---

## Step 2 — Import to Vercel

1. Go to https://vercel.com/new
2. **Import** your GitHub repo
3. Framework: **Other** (Vercel auto-detects `api/` routes)
4. Click **Deploy** (it will fail until env vars are set — that's OK)

---

## Step 3 — Add Vercel KV (stores applications)

1. Vercel project → **Storage** tab → **Create Database** → **KV**
2. Name it `asherscales-kv` → **Create**
3. **Connect to Project** → select your project
4. Vercel auto-adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`

---

## Step 4 — Environment variables

Project → **Settings** → **Environment Variables**

Add these for **Production**, **Preview**, and **Development**:

| Name | Value |
|------|--------|
| `BASE_URL` | `https://YOUR-DOMAIN.com` (your real domain, no trailing slash) |
| `DISCORD_CLIENT_ID` | `1518698291926405374` |
| `DISCORD_CLIENT_SECRET` | your secret from Discord portal |
| `DISCORD_BOT_TOKEN` | your bot token |
| `DISCORD_PUBLIC_KEY` | from Discord → General Information → **Public Key** |
| `DISCORD_APPLICATIONS_CHANNEL_ID` | `1515590291875172394` |
| `DISCORD_RESULTS_CHANNEL_ID` | `1447746335770935440` |

`KV_*` vars are added automatically from Step 3.

Click **Save** → **Redeploy** (Deployments → ⋯ → Redeploy)

---

## Step 5 — Connect your domain

1. Vercel project → **Settings** → **Domains**
2. Add your domain (e.g. `ashercreates.cc` and `www.ashercreates.cc`)
3. Vercel shows DNS records — add them at your registrar (Namecheap, Cloudflare, etc.):

   **For apex domain (`ashercreates.cc`):**
   - Type `A` → `76.76.21.21`

   **For www:**
   - Type `CNAME` → `cname.vercel-dns.com`

4. Wait for DNS (5–30 min). Vercel shows ✅ when ready.

5. Update `BASE_URL` env var to `https://ashercreates.cc` and redeploy if you used a placeholder.

---

## Step 6 — Discord OAuth redirect

1. https://discord.com/developers/applications → your app → **OAuth2**
2. **Redirects** — add:
   ```
   https://YOUR-DOMAIN.com/auth/discord/callback
   ```
3. Save

---

## Step 7 — Discord Interactions endpoint (Approve/Reject buttons)

Vercel can't run a 24/7 bot process. Buttons use an **Interactions URL** instead.

1. Discord Developer Portal → your app → **General Information**
2. Copy **Public Key** → paste into Vercel env as `DISCORD_PUBLIC_KEY`
3. Go to **Interactions Endpoint URL**
4. Enter:
   ```
   https://YOUR-DOMAIN.com/api/discord/interactions
   ```
5. Click **Save Changes** — Discord sends a test ping; it must succeed (deploy with env vars first)

---

## Step 8 — Invite bot to server

1. **OAuth2** → **URL Generator**
2. Scopes: `bot` + `applications.commands`
3. Permissions: View Channels, Send Messages, Embed Links, Read Message History, Use External Emojis
4. Open URL → authorize on your server

---

## Step 9 — Test live site

1. Open `https://YOUR-DOMAIN.com`
2. **Apply To Scale** → submit an application
3. Check applications channel: https://discord.com/channels/1447746334814896130/1515590291875172394
4. Click **Approved** or **Rejected**

---

## Your channels

| Purpose | Channel |
|---------|---------|
| Applications | `1515590291875172394` |
| Results | `1447746335770935440` |

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Interactions URL won't save | Redeploy Vercel first; ensure `DISCORD_PUBLIC_KEY` is set |
| OAuth redirect mismatch | `BASE_URL` and Discord redirect must match exactly |
| Applications don't persist | Connect Vercel KV to project |
| Bot can't post | Bot needs channel permissions in both channels |
| SSL / certificate on custom domain | Wait for Vercel domain verification |

---

## Local testing (optional)

```powershell
npm install
npx vercel login
npx vercel link
npx vercel env pull .env.local
npm run dev
```

Opens local preview with Vercel serverless routes.
