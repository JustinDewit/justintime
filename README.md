# JustInTime ⚡

An offline-first, install-to-home-screen PWA for running a structured **8-week VO2 max plan** — Runna-style daily guidance wrapped in a retro-cyberpunk telemetry HUD. No account, no backend, no network needed after first load.

**Live:** https://justindewit.github.io/justintime/

## Features
- **Today + week board** — today's session front and centre, the current week as day cards, week switcher and an 8-week roadmap strip.
- **Workout detail** — warm-up / main set / cool-down steps, target pace (min/km) and HR zone, coaching note, **treadmill mode** (km/h alongside pace).
- **Plan generator** — start date (default next Monday), any 3 training days (default Mon Speed / Wed Easy / Fri Long), optional gym-day tags, calibration from VO2 max (default 49.2), recent 5K or easy pace, and Zone 2 HR (default 154–162). Progressive overload with a W4 deload and W8 test/taper.
- **Rescheduling** — touch drag-and-drop (long-press a card's handle), action menu (move to tomorrow, pick date, swap, skip, restore), hard-day/gym-day warnings, 6-second **Undo**.
- **Heat & humidity adjuster** — offline feels-like/humidity sliders soften paces and switch cues to Zone 2/RPE effort when it's hot.
- **Holiday mode** — date ranges set to *All workouts*, *Easy only* or *Full break*; one tap to revert.
- **Live guided view** — huge step banner, drift-free countdown (wall-clock based), next-step preview, Pause/Next/Prev, beeps, Screen Wake Lock.
- **Log & adapt** — mark complete with feel/distance/time/HR/note; stats (streak, km, weekly target); suggestions to nudge speed paces ±4 s/km after consistent *Too Hard* / *Too Easy* ratings (you confirm).
- **Garmin & calendar** — structured `.fit` workout export, a watch-entry cheat sheet, `.ics` export for a week or the full plan.
- **Reliability** — local storage with `navigator.storage.persist()`, JSON backup/restore, schema migrations, update-available banner, offline indicator, battery saver / outdoor high-contrast mode.

## Getting your workouts onto a Garmin watch
Garmin's free APIs can't push workouts to a watch, so JustInTime gives you three honest options:
1. **`.fit` file → Garmin Connect website** (laptop): *Training & Planning → Workouts → Import*, then send to device. Or copy via USB into `GARMIN/NewFiles`.
2. **Cheat sheet** (phone only): the Garmin Connect *phone app* **cannot** import `.fit` workouts — copy the cheat sheet and punch it in under *Workouts → Create*.
3. **`.ics`** to see the plan in your calendar.

## Install on your phone
Open the live URL in Chrome (Android) → ⋮ → **Install app** / **Add to Home screen**. On iOS Safari: Share → **Add to Home Screen**. After the first load it works fully offline. Settings shows whether storage is marked *persistent*; export a JSON backup before switching phones.

## Development
```bash
npm i
npm run dev        # http://localhost:5173/justintime/
npm test           # unit tests (domain, storage, integrations)
npm run build      # typecheck + production build → dist/
npm run preview    # serve dist/ with the service worker
```
Settings → **Developer tools** has *Seed demo (Week 4)* and *Reset to blank*.

## Deploying to GitHub Pages
1. Push to `main`. The workflow `.github/workflows/deploy.yml` tests, builds and deploys.
2. One-time: repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. The Vite `base`, manifest `start_url`/`scope` and service-worker fallback all derive from `BASE_PATH`, which CI sets to `/<repo-name>/`. For a custom domain or user site, build with `BASE_PATH=/ npm run build`.

## Docs
- [AGENTS.md](AGENTS.md) — rules for extending the code (boundaries, dates, migrations, design tokens).
- [ARCHITECTURE.md](ARCHITECTURE.md) — data flow and how to add Firestore sync later.

## Stack
React 19 · TypeScript · Vite · vite-plugin-pwa (Workbox) · @dnd-kit/core · @garmin/fitsdk · lucide-react · Chakra Petch + JetBrains Mono (self-hosted) · Vitest.
