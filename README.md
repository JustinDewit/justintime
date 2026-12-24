# JustInTime — Maui Training Club 🌺

An offline-first, install-to-home-screen PWA for structured running plans — **VO2 Max**, **Half Marathon**, **Full Marathon**, or **Maintain & Fit** (4–52 weeks, optional target race date & 4th run/week) — wrapped in a sunny **Maui island** vibe with 6 animated anime runner avatars, 41 custom tropical stickers, pineapple & coconut buttons, lagoon water progress bars, and synthesized Hawaiian Web Audio sound effects (plus a ukulele welcome-back tune!). No account, no backend, no network needed after first load.

**Live:** https://justindewit.github.io/justintime/

## Features
- **Sunny Maui living backdrop** — time-of-day sky (dawn, sunny day, golden hour, starry night), drifting clouds, Haleakalā volcano, ocean waves, whale & dolphin, swaying palms, and a mood-matched beach prop (surfboard for Speed, honu turtle for Easy, offroad jeep for Long, hammock for Rest).
- **6 animated Maui runner avatars + 42 tropical stickers** — custom anime runner poses (`welcome`, `speed`, `easy`, `long`, `rest`, `celebrate`) animated with CSS motion & particles across Splash, Today, Detail, Guided View (switches live per step!), Complete Sheet, and Stats, plus 42 island stickers incl. Ukulele & Piano (view everything in Settings → *Runner avatars & sticker gallery*).
- **Maui Jam Studio (Ukulele · Piano · Steel Pan)** — floating **Ukulele** (left) and **Piano** (right) triggers on the sides open a full offline music studio! Strum 4 interactive koa-wood ukulele strings or tap chords, play a 10-white/7-black **Island Piano** or **Sunset Rhodes** keyboard with left-hand chords and slide glissando, jam on **Steel Pan**, layer/loop whole tunes with **Rec/Overdub**, grooves (`Chill`, `Bounce`, `Surf`), multi-track Song Roll, 3 starter tunes (*Maui Sunrise*, *Lagoon Chill*, *Haleakalā Sunset*), and save your tunes locally.
- **Island controls & water progress** — pineapple primary buttons, coconut complete & menu buttons, surfboard toggles, sandbar segmented controls, horizontal water-tube progress bars (with waves, bubbles, and draining Undo timer), and vertical tide-gauge charts in Stats (scrollable for long plans).
- **Welcome-back tune & onboarding sound kit** — 100% synthesized Web Audio (zero audio files, works completely offline): ukulele plucks, coconut bonks, water bloops, ocean swells, steel-drum step cues, gentle conch warnings, sounds during plan creation, and a ~9-second Aloha welcome tune on **every** cold launch and app resume (gated by a one-tap Welcome / Welcome Back splash when browsers block autoplay).
- **Multi-goal plan builder** — clear *Step 1 · Plan Builder* onboarding for **VO2 Max Boost** (6–12 wks), **Half Marathon** (8–52 wks, e.g. Oct 2027 race date), **Full Marathon** (12–52 wks, 2-week taper for ≥16 wks), or **Maintain & Fit** (4–24 wks). Pick any 3 training days plus an optional 4th easy run and Gym leg-day tags.
- **Smarter fitness calibration + `(i)` info tips** — quick presets, choose the one pace anchor you know best (**Recent Race 5K/10K/Half**, **Watch VO2 Max**, or **Easy Pace**), current weekly km, and Zone 2 HR — every field has a tap-to-open `(i)` tip explaining where to find it, including a built-in **Age / Max HR → Z2 estimator**.
- **Today + week board** — today's session front and centre with race countdown, weekly lagoon progress, swipeable week strip, week switcher and scrollable water-tube roadmap.
- **Workout detail** — warm-up / main set / cool-down steps, target pace (min/km) and HR zone, coaching note, **treadmill mode** (km/h alongside pace).
- **Tactile drag-and-drop rescheduling** — grab a card's sand grip handle to drag immediately (or press-and-hold any card) to move onto an empty day or swap with another workout, plus coconut action menu (move to tomorrow, pick date, swap, skip, restore), hard-day/gym-day warnings, and 6-second **Undo**.
- **Heat & humidity adjuster** — offline feels-like/humidity sliders soften paces and switch cues to Zone 2/RPE effort in the Maui sun.
- **Holiday mode** — date ranges set to *All workouts*, *Easy only* or *Full break*; one tap to revert.
- **Live guided view** — huge sunlight-readable step banner with live-switching runner avatar, drift-free countdown (wall-clock based), water progress tube, next-step preview, Pause/Next/Prev, island cues, Screen Wake Lock.
- **Log & adapt** — mark complete with celebratory avatar, feel/distance/time/HR/note; Island Stats (streak, km, weekly tide gauges); suggestions to nudge speed paces ±4 s/km after consistent *Too Hard* / *Too Easy* ratings (you confirm).
- **Garmin & calendar** — structured `.fit` workout export, a watch-entry cheat sheet, `.ics` export for a week or the full plan.
- **Reliability** — local storage with `navigator.storage.persist()`, JSON backup/restore, schema migrations (v4), update-available banner, offline indicator, battery saver / Maui sun contrast mode.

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
Settings → **Developer tools** has *Seed demo (Week 4)* and *Reset to blank*. Settings → **Runner avatars & sticker gallery** shows all 6 animated anime runner avatars and 42 tropical stickers.

## Deploying to GitHub Pages
1. Push to `main`. The workflow `.github/workflows/deploy.yml` tests, builds and deploys.
2. One-time: repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. The Vite `base`, manifest `start_url`/`scope` and service-worker fallback all derive from `BASE_PATH`, which CI sets to `/<repo-name>/`. For a custom domain or user site, build with `BASE_PATH=/ npm run build`.

## Docs
- [AGENTS.md](AGENTS.md) — rules for extending the code (boundaries, dates, migrations, design tokens, art & sound).
- [ARCHITECTURE.md](ARCHITECTURE.md) — data flow and how to add Firestore sync later.

## Stack
React 19 · TypeScript · Vite · vite-plugin-pwa (Workbox) · @dnd-kit/core · @garmin/fitsdk · lucide-react · Fredoka + Nunito + Pacifico (self-hosted) · Web Audio API (synthesized) · Vitest.
