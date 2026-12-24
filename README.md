# JustInTime — Maui Training Club 🌺

An offline-first, install-to-home-screen PWA for running a structured **8-week VO2 max plan** — Runna-style daily guidance wrapped in a sunny **Maui island** vibe with custom tropical stickers, pineapple & coconut buttons, lagoon water progress bars, and synthesized Hawaiian Web Audio sound effects (plus a ukulele welcome tune!). No account, no backend, no network needed after first load.

**Live:** https://justindewit.github.io/justintime/

## Features
- **Sunny Maui living backdrop** — time-of-day sky (dawn, sunny day, golden hour, starry night), drifting clouds, Haleakalā volcano, ocean waves, whale & dolphin, swaying palms, and a mood-matched beach prop (surfboard for Speed, honu turtle for Easy, offroad jeep for Long, hammock for Rest).
- **41 tropical sticker illustrations** — surfboards, offroad jeep, honu sea turtle, humpback whale, dolphins, pineapples, coconuts, shave ice, ukulele, tiki, rainbow, shaka, coconut kettlebell and more (view all of them in Settings → *Island sticker gallery*).
- **Island controls & water progress** — pineapple primary buttons, coconut complete & menu buttons, surfboard toggles, sandbar segmented controls, horizontal water-tube progress bars (with waves, bubbles, and draining Undo timer), and vertical tide-gauge charts in Stats.
- **Island sound kit & Hawaiian welcome tune** — 100% synthesized Web Audio (zero audio files, works completely offline): ukulele plucks, coconut bonks, water bloops, ocean swells, steel-drum step cues, gentle conch warnings, and a ~9-second Aloha welcome tune on launch (with a one-tap Aloha splash and a replay button in Settings).
- **Today + week board** — today's session front and centre, weekly lagoon progress, swipeable week strip, week switcher and water-tube 8-week roadmap.
- **Workout detail** — warm-up / main set / cool-down steps, target pace (min/km) and HR zone, coaching note, **treadmill mode** (km/h alongside pace).
- **Plan generator** — start date (default next Monday), any 3 training days (default Mon Speed / Wed Easy / Fri Long), optional gym-day tags, calibration from VO2 max (default 49.2), recent 5K or easy pace, and Zone 2 HR (default 154–162). Progressive overload with a W4 deload and W8 test/taper.
- **Rescheduling** — touch drag-and-drop (long-press a card's handle), coconut action menu (move to tomorrow, pick date, swap, skip, restore), hard-day/gym-day warnings, 6-second **Undo**.
- **Heat & humidity adjuster** — offline feels-like/humidity sliders soften paces and switch cues to Zone 2/RPE effort in the Maui sun.
- **Holiday mode** — date ranges set to *All workouts*, *Easy only* or *Full break*; one tap to revert.
- **Live guided view** — huge sunlight-readable step banner, drift-free countdown (wall-clock based), water progress tube, next-step preview, Pause/Next/Prev, island cues, Screen Wake Lock.
- **Log & adapt** — mark complete with feel/distance/time/HR/note; Island Stats (streak, km, weekly tide gauges); suggestions to nudge speed paces ±4 s/km after consistent *Too Hard* / *Too Easy* ratings (you confirm).
- **Garmin & calendar** — structured `.fit` workout export, a watch-entry cheat sheet, `.ics` export for a week or the full plan.
- **Reliability** — local storage with `navigator.storage.persist()`, JSON backup/restore, schema migrations (v3), update-available banner, offline indicator, battery saver / Maui sun contrast mode.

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
npm test           # unit tests (domain, storage, integrations, sound & art)
npm run build      # typecheck + production build → dist/
npm run preview    # serve dist/ with the service worker
```
Settings → **Developer tools** has *Seed demo (Week 4)* and *Reset to blank*. Settings → **Island sticker gallery** shows all 41 tropical assets.

## Deploying to GitHub Pages
1. Push to `main`. The workflow `.github/workflows/deploy.yml` tests, builds and deploys.
2. One-time: repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. The Vite `base`, manifest `start_url`/`scope` and service-worker fallback all derive from `BASE_PATH`, which CI sets to `/<repo-name>/`. For a custom domain or user site, build with `BASE_PATH=/ npm run build`.

## Docs
- [AGENTS.md](AGENTS.md) — rules for extending the code (boundaries, dates, migrations, design tokens, art & sound).
- [ARCHITECTURE.md](ARCHITECTURE.md) — data flow and how to add Firestore sync later.

## Stack
React 19 · TypeScript · Vite · vite-plugin-pwa (Workbox) · @dnd-kit/core · @garmin/fitsdk · lucide-react · Fredoka + Nunito + Pacifico (self-hosted) · Web Audio API (synthesized) · Vitest.
