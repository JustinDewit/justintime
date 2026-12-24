# AGENTS.md — JustInTime

Guide for AI agents and humans extending this repo. Read fully before editing. Keep this file < 12 KB.

## What this is
Offline-first PWA (React 19 + TypeScript + Vite) for an 8-week VO2 max running plan. Deployed as static files to GitHub Pages. **No backend, no login in v1.** All state lives on-device behind `PlanRepository`.

## Commands
```bash
npm i            # install
npm run dev      # dev server (http://localhost:5173/justintime/)
npm test         # vitest — domain, storage, integrations (pure, node env)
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
src/theme/         mood palettes (moods.ts), canvas background, design tokens (tokens.css).
src/app/           store (StoreProvider/useStore, undo), PWA hooks, App shell, nav.
src/components/    dumb shared UI (Sheet, Switch/Seg, Toast, workout bits).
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

## Plan generator
`domain/plan.ts` — tables `SPEED_TABLE`, `EASY_MIN`, `LONG_KM` indexed by week (1–8). W4 = deload, W8 = test/taper. Paces come from `domain/pace.ts` (Daniels VDOT ≈ VO2 max, or recent 5K / easy pace if supplied). To tweak progression, edit the tables; tests assert monotonic build + deload + taper.

## Migrations (schema changes)
- `SCHEMA_VERSION` lives in `src/domain/defaults.ts`.
- To change persisted shape: append step `MIGRATIONS[n] = (s) => ({ ...s, …, schemaVersion: n+1 })` in `src/storage/migrations.ts`, bump `SCHEMA_VERSION`, add a test in `storage.test.ts`.
- Never delete or reorder steps. Steps must tolerate missing optional fields.
- Newer-than-known data is **rejected**, never downgraded. Corrupt data is quarantined (`justintime:state:corrupt:<ts>`) and the previous good copy (`justintime:state:prev`) is kept.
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

## UI / design system
- Vanilla CSS. Tokens in `src/theme/tokens.css` (`--accent`, `--accent2`, panel, hairline, fonts, safe-area vars). App sets `--accent/--accent2` from `MOODS[mood]` (`theme/moods.ts`) — moods: `speed` heatwave magenta/amber, `easy` coolant cyan/teal, `long` ultraviolet/gold, `rest` midnight indigo/phosphor.
- Fonts: Chakra Petch (display), JetBrains Mono (numbers — use class `num` / `font-variant-numeric: tabular-nums`). Self-hosted via @fontsource for offline.
- Panels: `.hud` class (translucent, 1px glow hairline, chamfered corners via clip-path).
- Touch targets ≥ 44px. Drag handles: `touch-action:none`; draggable cards `user-select:none`; body `overscroll-behavior-y:contain`.
- Header/bottom nav pad with `env(safe-area-inset-*)`; viewport uses `viewport-fit=cover`.
- Battery saver / outdoor mode sets `:root.hc` (high contrast) + `:root.lite` (frozen canvas, no animation); `prefers-reduced-motion` sets `.lite` only. Any new animation must respect `.lite`.

## Drag & drop
`features/week-board/WeekBoard.tsx` uses `@dnd-kit/core`: MouseSensor (distance 6), TouchSensor (delay 120 ms, tolerance 8) so vertical scroll wins. Drop onto an occupied day = swap. Warnings from `domain/warnings.ts` are non-blocking nudges. All schedule mutations go through `act(label, (workouts, now) => …)` from `useStore()`, which snapshots state for the 6 s Undo toast.

## Live HUD
Timers derive from `Date.now()` deltas (`domain/hud.ts`), never decrementing counters. Wake Lock re-acquired on `visibilitychange`; unsupported → visible notice.

## PWA / GitHub Pages
- `vite.config.ts`: `base` = `process.env.BASE_PATH ?? '/justintime/'`. Manifest `id`/`start_url`/`scope` and Workbox `navigateFallback` derive from it — **change only `BASE_PATH`**, never hardcode paths. Use `import.meta.env.BASE_URL` for asset URLs in code.
- `registerType: 'prompt'`: `src/app/pwa.tsx` (`useRegisterSW`) shows an update banner; user taps Reload. Never switch to auto-skipWaiting mid-workout.
- Icons in `public/` (192, 512, maskable 512 with 80% safe zone, apple-touch-icon, favicon.svg).

## Don'ts
- No backend calls, analytics, or third-party CDNs (breaks offline + privacy).
- No new heavy deps without need; check bundle (`npm run build` output).
- Don't silently drop features — stub with a clear UI note instead.
