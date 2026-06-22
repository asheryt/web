# asherscales setup guide

## Your channels (already configured)

| What | Channel link | ID |
|------|--------------|-----|
| **Applications** (new submissions land here) | [open](https://discord.com/channels/1447746334814896130/1515590291875172394) | `1515590291875172394` |
| **Results** (approve/reject pings go here) | [open](https://discord.com/channels/1447746334814896130/1447746335770935440) | `1447746335770935440` |

---

## Step 1 — Create a Discord bot (one time)

1. Go to **https://discord.com/developers/applications**
2. Click **New Application** → name it e.g. `asherscales applications` → **Create**
3. Open **Bot** (left sidebar) → **Reset Token** → **Copy** → save it somewhere safe  
   → this is your **`DISCORD_BOT_TOKEN`**
4. Under Bot, turn **ON**: **Public Bot** (optional) and leave defaults otherwise

---

## Step 2 — Get Client ID + Secret (for “Connect Discord” on the website)

1. In the same app, open **OAuth2**
2. Copy **Client ID** → **`DISCORD_CLIENT_ID`**
3. Click **Reset Secret** → copy → **`DISCORD_CLIENT_SECRET`**
4. Under **Redirects**, click **Add Redirect** and paste:
   ```
   http://localhost:3000/auth/discord/callback
   ```
   (When you deploy live, add your real domain too, e.g. `https://yoursite.com/auth/discord/callback`)
5. Save changes

---

## Step 3 — Invite the bot to your server

1. Still in **OAuth2**, open **URL Generator**
2. Scopes: check **`bot`** and **`applications.commands`**
3. Bot permissions: check at least:
   - View Channels
   - Send Messages
   - Send Messages in Threads
   - Embed Links
   - Read Message History
   - Use External Emojis
4. Copy the generated URL at the bottom → open in browser → pick your server → **Authorize**

The bot must be in the server that has your two channels.

---

## Step 4 — Create your `.env` file

In PowerShell, from the project folder:

```powershell
cd c:\Users\gaher\exampleproj
copy .env.example .env
notepad .env
```

Fill in **only these 3 secrets** (the channel IDs are already set):

```env
DISCORD_CLIENT_ID=paste_client_id_here
DISCORD_CLIENT_SECRET=paste_client_secret_here
DISCORD_BOT_TOKEN=paste_bot_token_here

DISCORD_APPLICATIONS_CHANNEL_ID=1515590291875172394
DISCORD_RESULTS_CHANNEL_ID=1447746335770935440
```

Save and close Notepad.

---

## Step 5 — Install and run

```powershell
cd c:\Users\gaher\exampleproj
npm install
npm start
```

You should see:
```
asherscales running at http://localhost:3000
Discord bot connected
```

Open **http://localhost:3000** in your browser.

---

## Step 6 — Test it

1. Go to **Apply To Scale** → **for creators** (or businesses)
2. Click **Connect Discord** → authorize → submit the form
3. Check your **applications channel**:  
   https://discord.com/channels/1447746334814896130/1515590291875172394  
   You should see the embed + **Approved** / **Rejected** buttons
4. Click **Approved** → user gets pinged in **results channel**  
   https://discord.com/channels/1447746334814896130/1447746335770935440  
   + a DM
5. Or click **Rejected** → pick reasons from the dropdown → same results channel + DM

---

## What you need (checklist)

| Item | Where to get it |
|------|-----------------|
| `DISCORD_BOT_TOKEN` | Developer Portal → your app → **Bot** → Reset Token |
| `DISCORD_CLIENT_ID` | Developer Portal → **OAuth2** → Client ID |
| `DISCORD_CLIENT_SECRET` | Developer Portal → **OAuth2** → Client Secret |
| Applications channel | Already set: `1515590291875172394` |
| Results channel | Already set: `1447746335770935440` |

You do **not** need to look up channel IDs yourself — they’re already in `.env.example`.

---

## If something breaks

| Problem | Fix |
|---------|-----|
| `Discord bot disabled` in console | Bot token or applications channel ID missing in `.env` |
| Bot online but no embed on submit | Bot needs **View Channel** + **Send Messages** in the applications channel |
| Connect Discord fails | Check Client ID/Secret and redirect URL `http://localhost:3000/auth/discord/callback` |
| No ping in results channel | Bot needs access to the results channel too |
| `npm install` fails | Run PowerShell as normal user; try `npm.cmd install` |

---

## Going live (later)

1. Host the site (VPS, Railway, etc.)
2. Set `BASE_URL=https://your-domain.com` in `.env`
3. Add `https://your-domain.com/auth/discord/callback` to Discord OAuth redirects
4. Keep the same bot token and channel IDs
