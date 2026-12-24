# AGENTS.md — JustInTime

Guide for AI agents and humans extending this repo. Read fully before editing. Keep this file < 12 KB.

## What this is
Offline-first PWA (React 19 + TypeScript + Vite) for an 8-week VO2 max running plan — **Aloha Maui** sunny island theme with synthesized Hawaiian Web Audio cues and custom vector sticker art. Deployed as static files to GitHub Pages. **No backend, no login in v1.** All state lives on-device behind `PlanRepository`.

## Commands
```bash
npm i            # install
npm run dev      # dev server (http://localhost:5173/justintime/)
npm test         # vitest — domain, storage, integrations, sound & art (pure, node env)
npm run typecheck
npm run build    # tsc --noEmit && vite build → dist/
npm run preview  # serve dist/ (PWA/SW active here, not in dev)
```
Always run `npm test && npm run build` before committing. CI (`.github/workflows/deploy.yml`) runs both and deploys on push to `main`.

## Folder boundaries (enforced by convention — respect the arrows)
```
src/domain/        pure TS, NO React, NO DOM, NO storage. Deterministic & unit-tested.
src/storage/       PlanRepository + adapters, migrations, backup, persistence. Imports domain only.
src/integrations/  Garmin (.fit, cheat sheet, sync stub), calendar (.ics). Imports domain only.
src/lib/           tiny browser helpers (deliver.ts: Web Share → download fallback).
src/theme/         mood palettes (moods.ts), IslandScene + island.css, tokens.css,
                   art/ (41 Maui SVG sticker components + ArtGallery),
                   sound/ (Web Audio synth, sfx, Hawaiian welcome tune, React hooks).
src/app/           store (StoreProvider/useStore, undo), PWA hooks, App shell, nav.
src/components/    shared UI (AlohaSplash, Sheet, Switch/Seg, Toast, Water, workoutBits).
src/features/<f>/  one folder per feature: today, week-board, workout-detail, live-hud,
                   holiday-mode, plan-setup, stats, settings. Own CSS file per feature.
```
Rules:
- `domain` must never import from `app`, `features`, `storage`, `theme` or React.
- Features talk to state only via `useStore()` (`src/app/store.tsx`); never touch `localStorage` directly.
- Only `src/storage/index.ts` chooses the active adapter.
- New business rules go in `src/domain/` with a test in `domain.test.ts`.

## Data model & sync readiness
Types: `src/domain/types.ts`. Every persisted entity (`Workout`, `HolidayRange`, `PlanSettings`) extends `SyncFields`:
- `id` — UUID (`newId()` in `domain/ids.ts`, `crypto.randomUUID` with fallback)
- `updatedAt` — ISO timestamp, **bump on every mutation** (`nowIso()`)
- `ownerId?` — empty in v1; set to Firebase `uid` when cloud sync arrives
`mergeById` in `storage/cloudSync.ts` resolves conflicts last-writer-wins on `updatedAt`.

## Dates — timezone discipline (non-negotiable)
- Scheduled dates are **local `YYYY-MM-DD` strings** (`ISODate`). Never store `Date` objects or UTC timestamps for schedule.
- Use helpers in `domain/dates.ts` (`todayISO`, `addDays`, `diffDays`, `weekday`, `mondayOf`, `nextMonday`, `planWeekOf`, …). Only `todayISO` reads the local clock; all other calendar math is pure Y-M-D arithmetic (UTC-anchored internally) so DST/travel never shifts a day.
- Never call `new Date('YYYY-MM-DD')` (parses as UTC). Never `toISOString().slice(0,10)` for a local date.
- `updatedAt`/completion timestamps may be ISO instants — they are metadata, not schedule.

## Prescriptions are immutable; transforms are view-time
`Workout.prescription` is generated once by `domain/plan.ts`. Holiday mode, heat adjustment and accepted adaptation offsets (`Workout.paceOffsetSec`, speed/test only) are layered in `domain/resolve.ts` (`resolveAll`) at render time. That makes every transform reversible — **don't mutate prescriptions to implement a mode.**

## Migrations (schema changes)
- `SCHEMA_VERSION` lives in `src/domain/defaults.ts` (currently **v3**).
- History: v1→v2 added holiday sync fields; v2→v3 replaced `prefs.beeps` with `prefs.sound` + `prefs.welcomeTune`.
- To change persisted shape: append step `MIGRATIONS[n] = (s) => ({ ...s, …, schemaVersion: n+1 })` in `src/storage/migrations.ts`, bump `SCHEMA_VERSION`, add a test in `storage.test.ts`.
- Never delete or reorder steps. Newer-than-known data is **rejected**, never downgraded. Corrupt data is quarantined (`justintime:state:corrupt:<ts>`) with previous copy at `justintime:state:prev`.
- Backup files (`exportBackup`) go through the same `migrate()` on import.

## Storage & persistence
- Key: `justintime:state` (single JSON doc). Adapter: `storage/localStorageRepository.ts`.
- `navigator.storage.persist()` is requested after onboarding; status shown in Settings.
- JSON backup: Web Share (Android rejects `.json`, so it retries as `*.json.txt` text/plain), else download. Import accepts `.json`/`.txt`.

## Garmin & calendar
- `.fit` workout: `integrations/garmin/fitExport.ts` via `@garmin/fitsdk`. Encoder writes **main fields only** — pass raw scaled values (time ms, distance cm, speed mm/s, HR bpm+100; repeat steps use `repeatUntilStepsCmplt`). `verifyFit()` decodes the result as a self-check; UI surfaces errors inline.
- Garmin Connect *phone app* cannot import `.fit` workouts — keep the UI hint. Cheat sheet (`cheatSheet.ts`) is the phone-only path.
- `GarminSyncAdapter` (`syncAdapter.ts`) is a read-only stub for future activity pulls. **Never** add credential scraping / unofficial APIs.
- `.ics`: all-day `VALUE=DATE` events (timezone-proof).

## UI / design system ("Aloha Maui")
- Vanilla CSS. Tokens in `src/theme/tokens.css` (sunny sky `#8fe3ff`, sea `#19c3d1`, sand `#ffe7b3`, coral `#ff7a59`, hibiscus `#ff4f8b`, pineapple `#ffcc3d`, palm `#34c26f`, coconut `#7a4524`, readable navy ink `#16324f`). App sets `--accent`, `--accent-2`, `--accent-ink` from `MOODS[mood]` (`theme/moods.ts`): `speed` Surf’s Up, `easy` Lagoon, `long` Road to Hāna, `rest` Beach Day.
- Fonts (self-hosted via `@fontsource*` for offline): **Fredoka Variable** (display), **Nunito Variable** (body & tabular numerals `.num`), **Pacifico** (script brand wordmark `.script`).
- Background: `src/theme/IslandScene.tsx` + `island.css` — time-of-day sky (`skyPhase`), drifting clouds, Haleakalā, ocean waves, whale/dolphin, beach props, swaying palms, and mood-specific hero prop (surfboard / honu / jeep / hammock). CSS transforms only.
- Buttons: `.btn.pineapple` (`.btn.primary`, diamond skin + leafy crown), `.btn.coconut` (fibrous husk), `.btn.lagoon` (water blue), `.icon-btn.coco` (three-eyed coconut menu button). Controls: surfboard `.switch`, sandbar `.seg`, sunny range slider.
- Water progress: `src/components/Water.tsx` (`WaterBar` horizontal glass tube with waves/bubbles + `drainMs` for Undo toast; `WaterColumn` vertical tide gauge for Stats).
- Cards: `.hud` frosted cream-white rounded panels with soft shadows.
- Vector art: `src/theme/art/` — 41 Maui sticker SVGs on `viewBox="0 0 64 64"` with soft navy outline (`#1d3a5c`). Exported individually and in `ART`; previewed in Settings → *Island sticker gallery* (`<ArtGallery />`).
- Battery saver / Maui sun contrast sets `:root.hc` (opaque white cards, high contrast haze) + `:root.lite` (frozen animations/blur); `prefers-reduced-motion` sets `.lite` only. Any new animation must respect `.lite`.
- Touch targets ≥ 44px. Drag handles: `touch-action:none`; draggable cards `user-select:none`; body `overscroll-behavior-y:contain`. Safe-area insets on header and bottom nav (`viewport-fit=cover`).

## Island sound kit (`src/theme/sound/`)
- 100% synthesized Web Audio API (no audio files to cache). Master gain + compressor in `engine.ts`.
- `sfx(name)` plays short throttled island cues (ukulele pluck, coconut bonk, water bloop, ocean wave, steel drum, conch warning, shaker, chirp). Safe no-op when muted/locked/unsupported.
- `welcome.ts`: ~9 s Hawaiian-style ukulele tune with ocean wave bed + ipu/shaker groove (`playWelcomeTune`, `stopWelcomeTune`, `scheduleWelcomeTune`).
- `AlohaSplash` (`src/components/AlohaSplash.tsx`) unlocks audio and starts the welcome tune on a single tap once per launch; `useWelcomeTune()` handles auto-start / gesture fallback without double-playing. `useSoundPrefsSync()` mirrors `prefs.sound`.

## Drag & drop & Live Guided View
- `features/week-board/WeekBoard.tsx`: `@dnd-kit/core`, MouseSensor (distance 6), TouchSensor (delay 120 ms, tolerance 8). Drop on occupied day = swap. Warnings are non-blocking nudges. All schedule mutations go through `act(label, (workouts, now) => …)` (6 s Undo toast).
- `features/live-hud/LiveHud.tsx`: timers derive from `Date.now()` deltas (`domain/hud.ts`); Wake Lock re-acquired on `visibilitychange`.

## PWA / GitHub Pages
- `vite.config.ts`: `base` = `process.env.BASE_PATH ?? '/justintime/'`. Manifest `id`/`start_url`/`scope` and Workbox `navigateFallback` derive from it — **change only `BASE_PATH`**, never hardcode paths.
- `registerType: 'prompt'`: `src/app/pwa.tsx` (`useRegisterSW`) shows a sunny update banner; user taps Reload.
- Icons in `public/` (192, 512, maskable 512 with `#8fe3ff` bleed & 80% safe zone, apple-touch-icon, favicon.svg).

## Don'ts
- No backend calls, analytics, external audio/image URLs, or third-party CDNs (breaks offline + privacy).
- Keep SVG art self-contained inline; keep synthesized sounds lightweight and gated by `prefs.sound`.
- Don't silently drop features — stub with a clear UI note instead.
