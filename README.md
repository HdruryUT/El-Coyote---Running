# El Coyote — Marathon Training App

Training for the **Utah Valley Marathon, June 5, 2027** (goal 2:48:00), in a western dashboard:
glass cards over a real desert photo, with a hologram of you on Home and a black cat in a cowboy
hat that wanders around it (tap the player name for its secret dance).

| Page | What's there |
|---|---|
| **Home** | Verse of the day, hologram, today, this week, latest run, training load, goal check, and a tile for every page |
| **Calendar** | Month grid of planned vs. done, warm-up and cool-down for each run, the 22-week block, and the research behind it |
| **Analyzer** | One run: heart rate, pace and elevation with a scrubber, mile splits, zones, route |
| **Strength** | Monday and Friday sessions for the current phase |
| **Fuel** | Fuel calculator, eating, grocery |
| **Race** | Course profile, race-day plan with the watch workout, gear, and the archived Escalante course |
| **Paces** | Training paces from a recent run, and the race goal |
| **Year** | Daily heatmap, miles by month, highlights |
| **Connections** | Strava and Apple Health, manual token, demo data |

**Day** is golden hour with an orange accent and "Red River Valley" (harmonica and men's harmonies).
**Night** is the Milky Way with a turquoise accent and "Streets of Laredo" (a slow waltz).
**Auto** follows the real sun where you are (it asks for your location once and falls back to Orem).

Both are traditional cowboy songs in the public domain, arranged like an old gunfighter-ballad
record. The music and ambience are synthesized live in the browser (no audio files) and only start after a
click (browser rule). Photo credits are in `public/backdrops/CREDITS.txt`, the cat model's in
`public/models/CREDITS.txt`, and both are in the app footer.

The verse changes at midnight, with one for each date of the year, from the King James Version
(`src/data/verses.js`).

---

## Run it locally

Requires [Node.js](https://nodejs.org) (LTS). Check with `node -v`; if missing, install the
LTS build and reopen your terminal.

From this folder (the one with `package.json`):

```bash
npm install      # first time only
npm run dev      # opens http://localhost:5173
```

In VS Code: `File → Open Folder…` → pick this folder → open the terminal (`` Ctrl+` ``) →
run the two commands. Edits hot-reload in the browser.

## Deploy (Vercel)

Push to GitHub, then in Vercel: **Add New → Project → import the repo**. It auto-detects
Vite (build `npm run build`, output `dist`). Deploy. Every future `git push` redeploys.

---

## Your 3D character

Until you add a scan of yourself, the rock shows a hologram stand-in (in a cowboy hat). To use your own body:

1. **Capture a scan** with a phone 3D-scanning app — e.g. Polycam, Scaniverse or KIRI Engine.
   Stand still, arms slightly away from your sides, while someone walks a slow full circle
   around you (two passes: one at chest height, one lower). Good, even light helps a lot.
2. **Export as GLB** (`.glb`). If the app offers it, reduce/decimate the mesh so the file is
   ideally under ~20 MB — it downloads every time the app opens.
3. **Save it as `public/models/me.glb`.** Reload — the app finds it automatically, scales it to
   the rock and swaps out the hologram. Any height/units/orientation from the app is fine.

Heads-up: anything in `public/` is served publicly once deployed. `me.glb` is in `.gitignore`
so your scan stays on your machine; remove that line if you do want it on the live site.

## Personalize paces

Train at the fitness you have now, not at goal pace. On **Paces**, enter a recent race or use your
fittest synced run. After each checkpoint (10K on March 27, half on April 24), revisit the goal
there; the race watch plan follows it. On **Connections**:

- **Load demo data** — a made-up year of running, to try every page.
- **Connect Strava** — one-time authorization, then the app syncs
  everything since January 2026 itself, no tokens. Requires the app to be deployed (see below). Locally, before you've
  deployed, use the manual token on the same page instead.

### Connect Strava (one-time setup, after deploying)

Auto-refreshing Strava access without you re-pasting a token every few hours needs a
server to hold the app's **client secret** — a static site can't do that safely. This repo
ships that as a small serverless backend under `api/strava/*` (Vercel functions), already
wired up. To turn it on:

1. **Register a Strava API application** at <https://www.strava.com/settings/api>.
   - **Authorization Callback Domain**: your Vercel domain with no `https://` or path —
     e.g. `your-app.vercel.app`, or your custom domain if you set one.
   - Note the **Client ID** and **Client Secret** it gives you.
2. **Add environment variables in Vercel** — Project → Settings → Environment Variables:
   - `STRAVA_CLIENT_ID` — the Client ID from step 1.
   - `STRAVA_CLIENT_SECRET` — the Client Secret from step 1. Never commit this or prefix
     it with `VITE_` (that would ship it to the browser).
3. **Redeploy** (env var changes need a fresh deploy to take effect).
4. In the app, **Connections → Connect Strava**. You'll approve access on Strava's site
   once; after that it stays in sync.

The Analyzer's second-by-second charts use Strava's activity streams. Strava may require approval
for those; without them it shows splits and summary numbers. Heart rate zones use the max heart rate
you enter in the Analyzer.

Testing locally with the backend live requires the Vercel CLI (`vercel dev`, after
`vercel link` and `vercel env pull`) — plain `npm run dev` doesn't run the `/api` functions,
which is when the manual token is useful.

### Strava access token (manual fallback, works without deploying)

1. <https://www.strava.com/settings/api> → create an app (callback domain `localhost`).
2. Copy **Your Access Token** into the token field on Connections.
3. Tokens expire after a few hours; regenerate and re-paste when needed.

## Apple Health (sleep, HRV, resting heart rate)

A website can't read Apple Health, so an iPhone Shortcut sends it each morning to `/api/health/sync`.
It's kept in your own Redis database, and both sending and viewing need a key only you have.

1. **Storage.** In your Vercel project: **Storage → Create Database → Upstash for Redis**, pick the
   free plan if offered, and connect it to this project. That adds `KV_REST_API_URL` and
   `KV_REST_API_TOKEN` for you.
2. **Key.** Make a long random key with `openssl rand -hex 24`. In **Settings → Environment
   Variables**, add it as `HEALTH_KEY`. Never commit it or prefix it with `VITE_`.
3. **Redeploy**, so the new variables take effect.
4. **Unlock.** On the live site, open **Connections → Apple Health** and enter the key. Do this once in
   each browser you use.
5. **Shortcut.** Open the same page on your iPhone and follow **Set up the Shortcut on your iPhone**.

To shut out every device, change `HEALTH_KEY`, redeploy, and update the Shortcut. **Delete saved data**
on the Connections page erases what's stored; it never touches Apple Health itself.

Home's Recovery card compares last night with your own last 30 days. The rules are in
`src/utils/recovery.js`.

---

## Project structure

```
api/                      Vercel serverless functions (only live once deployed)
├─ _lib/strava.js         shared cookie + token-refresh helpers (not itself an endpoint)
├─ _lib/health*.js        Health storage, key checks, and parsing what the Shortcut sends
├─ strava/                login, callback, status, disconnect, activities (list), activity (one run)
└─ health/                sync (the Shortcut posts here), data, session (unlock a browser)

public/backdrops/         the day and night desert photos, desktop and phone sizes
public/models/            cat.glb, and your own me.glb (optional, git-ignored)

src/
├─ App.jsx                navigation, time of day and sound
├─ styles.css             theme (Day/Night CSS variables) and all styles
├─ pages/                 one file per page
├─ components/            the cards and sub-tabs the pages use
│  └─ ui/                 sidebar, page header, glass card, charts
├─ hooks/                 stored settings, goal, Strava sync, clock
├─ game/                  three.js stage: hologram/scan, rock, lasso, hat, cat; music and ambience
├─ data/
│  ├─ blocks/             one file per race: weeks, pacing, checkpoints, result
│  ├─ plan.js             picks the active block
│  ├─ strength.js, nutrition.js, verses.js
├─ utils/                 paces, schedule, stats, fuel, watch plan, sun, demo data
└─ services/strava.js     Strava fetch and storage
```

## Tweaking

- Workouts, distances, checkpoints → `src/data/blocks/utah-valley-2027.js`
- Race result, once it's run → `result` in the same file
- Race-day pacing → `pacing` in the same file. It's even pace until the course profile is added.
- A new race → add a block file and make it active in `src/data/plan.js`
- Meals, grocery, race morning, gear → `src/data/nutrition.js`
- Colors → the variables at the top of `src/styles.css`
- Desert photos → replace the files in `public/backdrops/` (and update the credits)

## Notes

- **Not medical advice.** Build mileage gradually, keep easy days easy, back off on sharp or
  worsening pain.
- The eating schedule assumes an evening (~6 PM) run — daytime meals are the fueling meals.
```
