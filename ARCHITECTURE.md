# Architecture — JustInTime

Offline-first running trainer PWA for multi-goal plans (VO2 Max, Half Marathon, Full Marathon, Maintain & Fit; 4–52 weeks) with a Maui island theme, live guided view, heat-adjusted paces, and Garmin/calendar exports.

## Layers

```mermaid
flowchart TD
  subgraph Device
    LS[(localStorage<br/>justintime:state)]
    Repo[PlanRepository<br/>src/storage]
    Store[StoreProvider / useStore<br/>src/app/store.tsx]
    Resolve[resolveAll<br/>src/domain/resolve.ts]
    Views[Features<br/>today · week-board · workout-detail · live-hud · stats · settings]
    Theme[Theme<br/>IslandScene · art/ · sound/ · Water]
    Int[Integrations<br/>.fit · cheat sheet · .ics]
    SW[Service worker<br/>Workbox precache]
  end
  LS <--> Repo
  Repo <--> Store
  Store --> Resolve --> Views
  Views -- "act(label, fn)" --> Store
  Views --> Theme
  Views --> Int
  SW -. "serves app shell offline" .-> Views
```

1. **Domain (`src/domain`)** — pure functions: multi-goal plan generation (`vo2max`, `half`, `marathon`, `maintain`, 4–52 wks, `raceDate`, optional `easy2` 4th run), anchor-aware pace math (VDOT from race 5K/10K/Half, watch VO2 max, or easy pace + Age/Max HR Z2 estimator), heat adjustment, holiday/offset resolution, schedule moves/swaps, warnings, adaptation suggestions, stats, HUD timer math. Fully unit-tested, no I/O.
2. **Storage (`src/storage`)** — `PlanRepository` (`load / save / clear / subscribe?`), adapter `LocalStorageRepository`, `migrate()` for schema upgrades (currently v4), JSON backup/restore, `navigator.storage.persist()` request, demo seeder, `cloudSync.ts` (Firestore adapter stub + `mergeById`).
3. **App (`src/app`)** — `StoreProvider` loads state via the repository, exposes `act(label, mutator)` which snapshots the previous state for Undo (6 s), saves, and syncs across tabs via `storage` events. `PwaProvider` wraps `useRegisterSW` (prompt-for-update, hourly check, offline-ready, online/offline state).
4. **Theme (`src/theme`)**:
   - `moods.ts` — 4 island palettes (`speed` Surf’s Up, `easy` Lagoon, `long` Road to Hāna, `rest` Beach Day) + local time-of-day `SKIES` (`dawn`/`day`/`golden`/`night`).
   - `IslandScene.tsx` + `island.css` — layered DOM/SVG Maui backdrop (CSS transform animations only, frozen in `.lite`).
   - `art/` — 41 inline SVG sticker components (`Pineapple`, `Coconut`, `Surfboard`, `Jeep`, `Honu`, `Whale`, `Ukulele`, `ShaveIce`, `Kettlebell`, etc.) + `ArtGallery`.
   - `sound/` — zero-asset Web Audio engine (`engine.ts` master gain `0.62` + compressor/unlock, `synth.ts` Karplus-Strong uke/steel drum/wave/conch/bonk/bloop voices, `sfx.ts` mapped UI cues with immediate first-tap unlock replay, `welcome.ts` ~9 s Hawaiian startup/resume tune, `useSound.ts` `useGlobalAudioUnlock` + `useWelcomeTune`).
5. **Shared UI (`src/components`)** — `RunnerAvatar.tsx` + `avatar.css` (6 animated 512×512 WebP portraits in `public/avatars/`), `Water.tsx` (`WaterBar` glass tube + `drainMs`, `WaterColumn` tide gauge), `AlohaSplash.tsx` (onboarding & returning *Welcome Back!* splash with avatar + 1-tap audio unlock/tune), `workoutBits.tsx`, `Sheet.tsx`, `controls.tsx`, `Toast.tsx`.
6. **Features** — read `state` + `resolveAll(state)` and call actions. They never persist directly.

## Data flow of a mutation
`WeekBoard` drag (0 ms instant via `[data-drag-handle]` `bypassActivationConstraint`, or 180 ms hold anywhere on card) → `DragOverlay` drop (`pointerWithin` → `closestCenter`) → `sfx('drop')` → `useScheduleActions().placeOn(id, date)` (swap if occupied) → `sfx('move'|'swap')` → `act(label, (workouts, now) => moveWorkout(workouts, id, date, now))` → domain returns new state (with `updatedAt` bumped) → repository `save` → render → Undo toast drains a `WaterBar` for 6 s.

## Why transforms are view-time
The stored `prescription` is the coach's original. `resolve.ts` derives what you actually see:
- **Holiday** `easy` → speed/long converted to Zone 2 easy runs; `break` → shown as paused (excluded from completion stats/streak breaks).
- **Adaptation** → `paceOffsetSec` shifts rep paces only.
- **Heat** → `domain/heat.ts`: +0.6 %/°C above 20 °C feels-like, +0.1 %/pt humidity above 60 % (when ≥ 15 °C), capped at 15 %; at ≥ 3 % or ≥ 24 °C cues flip to Zone 2 / RPE effort.

Turning any of these off restores the original exactly — nothing to "undo" in storage.

## Swapping in Firestore (multi-phone sync)
1. `npm i firebase`.
2. Implement `FirestoreRepository` in `src/storage/cloudSync.ts` (stub exists) against `PlanRepository`:
   ```ts
   initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
   ```
   Store workouts/holidays as sub-collections under `users/{uid}`; set `ownerId = uid`. Use `mergeById` (last-writer-wins on `updatedAt`) for the one-time local → cloud import.
3. Change the one line in `src/storage/index.ts` that picks the adapter.
4. Add Firebase Auth (Google Sign-In) and Firestore rules that restrict `users/{uid}` to `request.auth.uid == uid`.
No feature code changes needed — features only see `useStore()`.

## Garmin
- `fitExport.ts` builds `file_id` + `workout` + `workout_step` messages (warm-up, repeat block via `repeatUntilStepsCmplt`, recover, cool-down) with speed targets from the resolved pace range; `verifyFit` decodes the bytes before delivering.
- `GarminSyncAdapter` defines `isConnected()` / `listActivities(from, to)` for a future read-only pull (e.g., Personal API behind a small proxy). Not wired to UI.

## Extending
- **New sticker illustration**: add a component using `Svg`/`st` from `src/theme/art/types.tsx`, export from `src/theme/art/index.ts` and add it to `ART`.
- **New avatar pose**: drop a 512×512 WebP in `public/avatars/`, add the variant key to `RunnerAvatar.tsx` + `avatar.css`, and showcase it in Settings.
- **New island sound**: add a voice in `synth.ts` and a cue case in `sfx.ts` (update `ALL_SFX` in `sound.test.ts`).
- **New workout type / goal**: add to `SessionKind` or `PlanGoal`, generator tables in `plan.ts`, mood in `theme/moods.ts`, sticker in `components/workoutBits.tsx`.
- **Schema change**: see AGENTS.md → Migrations.
