# Architecture — JustInTime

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

1. **Domain (`src/domain`)** — pure functions: plan generation, pace math (VDOT), heat adjustment, holiday/offset resolution, schedule moves/swaps, warnings, adaptation suggestions, stats, HUD timer math. Fully unit-tested, no I/O.
2. **Storage (`src/storage`)** — `PlanRepository` (`load / save / clear / subscribe?`), adapter `LocalStorageRepository`, `migrate()` for schema upgrades (currently v3), JSON backup/restore, `navigator.storage.persist()` request, demo seeder, `cloudSync.ts` (Firestore adapter stub + `mergeById`).
3. **App (`src/app`)** — `StoreProvider` loads state via the repository, exposes `act(label, mutator)` which snapshots the previous state for Undo (6 s), saves, and syncs across tabs via `storage` events. `PwaProvider` wraps `useRegisterSW` (prompt-for-update, hourly check, offline-ready, online/offline state).
4. **Theme (`src/theme`)**:
   - `moods.ts` — 4 island palettes (`speed` Surf’s Up, `easy` Lagoon, `long` Road to Hāna, `rest` Beach Day) + local time-of-day `SKIES` (`dawn`/`day`/`golden`/`night`).
   - `IslandScene.tsx` + `island.css` — layered DOM/SVG Maui backdrop (CSS transform animations only, frozen in `.lite`).
   - `art/` — 41 inline SVG sticker components (`Pineapple`, `Coconut`, `Surfboard`, `Jeep`, `Honu`, `Whale`, `Ukulele`, `ShaveIce`, `Kettlebell`, etc.) + `ArtGallery`.
   - `sound/` — zero-asset Web Audio engine (`engine.ts` master chain/unlock, `synth.ts` Karplus-Strong uke/steel drum/wave/conch/bonk/bloop voices, `sfx.ts` 26 mapped UI cues, `welcome.ts` ~9 s Hawaiian startup tune, `useSound.ts` React hooks).
5. **Shared UI (`src/components`)** — `Water.tsx` (`WaterBar` glass tube + `drainMs`, `WaterColumn` tide gauge), `AlohaSplash.tsx` (one-tap audio unlock + tune on launch), `workoutBits.tsx`, `Sheet.tsx`, `controls.tsx`, `Toast.tsx`.
6. **Features** — read `state` + `resolveAll(state)` and call actions. They never persist directly.

## Data flow of a mutation
`WeekBoard` drop → `sfx('drop')` → `useScheduleActions().placeOn(id, date)` (swap if occupied) → `sfx('move'|'swap')` → `act(label, (workouts, now) => moveWorkout(workouts, id, date, now))` → domain returns new state (with `updatedAt` bumped) → repository `save` → render → Undo toast drains a `WaterBar` for 6 s.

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
- **New island sound**: add a voice in `synth.ts` and a cue case in `sfx.ts` (update `ALL_SFX` in `sound.test.ts`).
- **New workout type**: add to `SessionKind`, generator table in `plan.ts`, mood in `theme/moods.ts`, sticker in `components/workoutBits.tsx`.
- **Schema change**: see AGENTS.md → Migrations.
