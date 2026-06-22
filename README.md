# asherscales — site recreation

A recreation of [ashercreates.cc](https://ashercreates.cc/) with Discord-powered application review.

## Run

```powershell
cd c:\Users\gaher\exampleproj
npm install
copy .env.example .env
npm start
```

Open `http://localhost:3000`

## Discord bot setup

### 1. Create the app
1. Go to https://discord.com/developers/applications → **New Application**
2. **OAuth2** → add redirect: `http://localhost:3000/auth/discord/callback`
3. Copy **Client ID** + **Client Secret** → `.env`
4. **Bot** → reset token → copy **Bot Token** → `.env`
5. Enable **Message Content Intent** (optional) and invite bot with:
   - `applications.commands`
   - `bot` permissions: Send Messages, Embed Links, Read Message History, Use External Emojis

### 2. Channel IDs
| Variable | Purpose |
|----------|---------|
| `DISCORD_APPLICATIONS_CHANNEL_ID` | Staff review channel — embed + **Approved** / **Rejected** buttons |
| `DISCORD_RESULTS_CHANNEL_ID` | Results channel — pings applicants (`1447746335770935440`) |

### 3. How review works

**On submit** → rich embed posts to `#applications` with:
- All application fields (like the screenshot)
- Link buttons: Open Channel, TikTok, Instagram, Discord Profile
- **Approved** / **Rejected** buttons

**Approved** → posts in results channel + DMs user:
> Congratulations! You've been accepted to scale with Asher. Add Asher and DM him for more info.

**Rejected** → opens multi-select popup (pick 1+ reasons):
- inconsistent
- low quality videos (skull edits for ex)
- just started
- slop
- not scalable

Then posts in results channel + DMs user with all reasons listed; **selected reasons are bold + underlined**.

## Static-only

Double-click `index.html` for the landing page. Forms require `npm start` + Discord config.
