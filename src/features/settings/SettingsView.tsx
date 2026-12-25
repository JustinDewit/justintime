import { ChevronDown, Download, RefreshCw, ShieldAlert, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { usePwa } from '../../app/pwa';
import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { RunnerAvatar, type AvatarVariant } from '../../components/RunnerAvatar';
import { Switch } from '../../components/controls';
import { WEEKDAY_SHORT, formatShort } from '../../domain/dates';
import { PLAN_GOAL_META } from '../../domain/plan';
import { buildIcs } from '../../integrations/calendar/icsExport';
import { fullResetApp, updateApp } from '../../lib/appLifecycle';
import { deliverFile } from '../../lib/deliver';
import { exportBackup, importBackupFile, persistLabel, seedDemoWeek4 } from '../../storage';
import { ArtGallery, Calendar, CoconutDrink, Compass, ShaveIce, Sun, Tiki, Ukulele, Wave } from '../../theme/art';
import { playWelcomeTune, sfx, unlockAudio } from '../../theme/sound';
import { HeatAdjuster } from '../workout-detail/HeatAdjuster';
import './settings.css';

const AVATAR_LIST: { v: AvatarVariant; label: string }[] = [
  { v: 'welcome', label: 'Welcome' },
  { v: 'speed', label: 'Hard Run' },
  { v: 'easy', label: 'Easy Run' },
  { v: 'long', label: 'Long Run' },
  { v: 'rest', label: 'Rest Day' },
  { v: 'celebrate', label: 'Celebrate' },
];

export function SettingsView() {
  const { state, setPrefs, persist, resolved, replaceState, resetBlank, resetDefaultsInMemory, notify, today } = useStore();
  const { openSetup, setTab } = useUi();
  const pwa = usePwa();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'update' | 'reset' | null>(null);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const s = state.settings;
  const p = state.prefs;

  const onImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      const next = await importBackupFile(f);
      sfx('save');
      replaceState(next, `Backup restored · ${next.workouts.length} sessions`);
    } catch (err) {
      sfx('error');
      notify('Import failed', (err as Error).message);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="view settings-view">
      <h1 className="view-title rise">
        <Ukulele size={34} className="sticker" /> Settings
      </h1>

      <section className="hud set-sec" aria-labelledby="set-plan">
        <h2 id="set-plan" className="eyebrow">
          <Compass size={18} /> Plan
        </h2>
        <dl className="kv num">
          <div>
            <dt>Goal</dt>
            <dd>
              {PLAN_GOAL_META[s.goal ?? 'vo2max'].label} · {s.weeks ?? 8} wks
            </dd>
          </div>
          {s.raceDate && (
            <div>
              <dt>Race day</dt>
              <dd>{formatShort(s.raceDate)}</dd>
            </div>
          )}
          <div>
            <dt>Start</dt>
            <dd>{formatShort(s.startDate)}</dd>
          </div>
          <div>
            <dt>Days</dt>
            <dd>
              {WEEKDAY_SHORT[s.trainingDays.speed]} · {WEEKDAY_SHORT[s.trainingDays.easy]}
              {s.trainingDays.easy2 ? ` · ${WEEKDAY_SHORT[s.trainingDays.easy2]}` : ''} · {WEEKDAY_SHORT[s.trainingDays.long]}
            </dd>
          </div>
          <div>
            <dt>Gym</dt>
            <dd>{s.gymDays.length ? s.gymDays.map((d) => WEEKDAY_SHORT[d]).join(', ') : '—'}</dd>
          </div>
          <div>
            <dt>VO2 / Z2</dt>
            <dd>
              {s.calibration.vo2max} · {s.calibration.z2Low}–{s.calibration.z2High} bpm
            </dd>
          </div>
        </dl>
        <button className="btn pineapple block" onClick={() => openSetup(true)} id="set-edit-plan">
          Edit plan &amp; calibration
        </button>
      </section>

      <section className="hud set-sec" aria-labelledby="set-display">
        <h2 id="set-display" className="eyebrow">
          <Sun size={18} /> Display, sound &amp; training
        </h2>
        <Switch
          id="set-battery"
          checked={p.batterySaver}
          onChange={(v) => setPrefs({ batterySaver: v })}
          label="Battery saver · Maui sun contrast"
          hint="Freezes the animated scene, removes blur, boosts contrast"
        />
        <Switch id="set-treadmill" checked={p.treadmill} onChange={(v) => setPrefs({ treadmill: v })} label="Treadmill mode" hint="Show km/h alongside min/km everywhere" />
        <Switch id="set-sound" checked={p.sound} onChange={(v) => setPrefs({ sound: v })} label="Island sounds" hint="Ukulele, waves, steel drums & coconut taps" />
        <Switch
          id="set-welcome"
          checked={p.welcomeTune}
          onChange={(v) => setPrefs({ welcomeTune: v })}
          label="Aloha welcome tune"
          hint="Play a Hawaiian ukulele tune when the app opens"
        />
        <button
          className="btn sm lagoon block"
          onClick={() => {
            unlockAudio();
            void playWelcomeTune({ force: true });
          }}
          id="set-play-tune"
        >
          <Ukulele size={18} /> Play Aloha tune
        </button>
      </section>

      <section className="hud set-sec" aria-labelledby="set-heat">
        <h2 id="set-heat" className="eyebrow">
          <ShaveIce size={18} /> Heat adjuster (global)
        </h2>
        <HeatAdjuster enabled={p.heatGlobal} onToggle={(v) => setPrefs({ heatGlobal: v })} />
      </section>

      <section className="hud set-sec" aria-labelledby="set-data">
        <h2 id="set-data" className="eyebrow">
          <CoconutDrink size={18} /> Storage &amp; backup
        </h2>
        <p className={`persist ${persist}`}>
          {persist === 'persisted' ? <ShieldCheck size={16} /> : <ShieldAlert size={16} />}
          {persistLabel(persist)}
        </p>
        <div className="btn-row">
          <button
            className="btn sm"
            onClick={async () => {
              const r = await exportBackup(state);
              if (r !== 'cancelled') {
                sfx('export');
                notify(r === 'shared' ? 'Backup shared' : 'Backup downloaded');
              }
            }}
            id="set-export"
          >
            <Download size={14} /> Export JSON
          </button>
          <button className="btn sm" onClick={() => fileRef.current?.click()} id="set-import">
            <Upload size={14} /> Import
          </button>
          <input ref={fileRef} type="file" accept=".json,.txt,application/json,text/plain" hidden onChange={(e) => onImport(e.target.files?.[0])} id="set-import-file" />
        </div>
        <button
          className="btn sm block"
          onClick={() => {
            sfx('export');
            void deliverFile(buildIcs(resolved), `justintime-${s.goal ?? 'vo2max'}-${s.weeks ?? 8}wk.ics`, 'text/calendar');
          }}
          id="set-ics"
        >
          <Calendar size={16} /> Full {s.weeks ?? 8}-week plan .ics
        </button>
        <p className="small muted">Backups share straight to Drive/Files on Android; desktop downloads a file. Data never leaves your device otherwise.</p>
      </section>

      <section className="hud set-sec" aria-labelledby="set-app-updates">
        <h2 id="set-app-updates" className="eyebrow">
          <Wave size={18} /> App Data &amp; Updates
        </h2>
        <dl className="kv num">
          <div>
            <dt>Version</dt>
            <dd>{__APP_VERSION__}</dd>
          </div>
          <div>
            <dt>Offline</dt>
            <dd>{pwa.offlineReady ? 'Ready — works without signal' : 'Caching…'}</dd>
          </div>
          <div>
            <dt>Network</dt>
            <dd>{pwa.online ? 'Online' : 'Offline'}</dd>
          </div>
        </dl>

        <div className="app-ctl-group">
          <button
            type="button"
            className="btn sm block app-ctl-btn"
            disabled={busy !== null}
            onClick={async () => {
              setUpdateMsg(null);
              setBusy('update');
              try {
                const res = await updateApp();
                if (res.status === 'offline') {
                  sfx('error');
                  setUpdateMsg("Offline — couldn't update right now");
                  setBusy(null);
                }
              } catch {
                sfx('error');
                setUpdateMsg("Offline — couldn't update right now");
                setBusy(null);
              }
            }}
            id="set-update-app"
          >
            <RefreshCw size={14} className={busy === 'update' ? 'spin' : undefined} />
            {busy === 'update' ? 'Updating app…' : 'Update app (clear cache)'}
          </button>
          <p className="app-ctl-hint">Pulls the latest version. Keeps your saved data.</p>
          {updateMsg && (
            <p className="app-ctl-status warn" role="status" id="set-update-status">
              {updateMsg}
            </p>
          )}
        </div>

        <div className="app-ctl-group app-ctl-caution">
          {!confirmReset ? (
            <>
              <button
                type="button"
                className="btn sm block caution app-ctl-btn"
                disabled={busy !== null}
                onClick={() => {
                  setUpdateMsg(null);
                  setConfirmReset(true);
                }}
                id="set-full-reset"
              >
                <Trash2 size={14} /> Full reset (data &amp; cache)
              </button>
              <p className="app-ctl-hint">Erases this app&apos;s saved data and cached files.</p>
            </>
          ) : (
            <div className="reset-confirm" role="region" aria-label="Confirm full reset" id="set-reset-confirm">
              <p className="reset-confirm-title">Erase JustInTime&apos;s saved data &amp; cache?</p>
              <p className="reset-confirm-copy">
                This resets JustInTime to defaults and clears only this app&apos;s cached files. Other apps on this domain are untouched.
              </p>
              <button
                type="button"
                className="btn sm ghost reset-export-btn"
                disabled={busy !== null}
                onClick={async () => {
                  const r = await exportBackup(state);
                  if (r !== 'cancelled') {
                    sfx('export');
                    notify(r === 'shared' ? 'Backup shared' : 'Backup downloaded');
                  }
                }}
                id="set-reset-export"
              >
                <Download size={14} /> Export backup first
              </button>
              <div className="btn-row">
                <button
                  type="button"
                  className="btn sm"
                  disabled={busy !== null}
                  onClick={() => setConfirmReset(false)}
                  id="set-reset-cancel"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn sm danger"
                  disabled={busy !== null}
                  onClick={async () => {
                    setBusy('reset');
                    const res = await fullResetApp();
                    if (res.status === 'offline-reset') {
                      sfx('skip');
                      setTab('today');
                      resetDefaultsInMemory(
                        "Local data was cleared and reset to defaults. Cached files were kept because you're offline — cache refresh needs an internet connection.",
                      );
                    }
                  }}
                  id="set-reset-go"
                >
                  {busy === 'reset' ? 'Resetting…' : 'Yes, full reset'}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <details className="hud set-sec dev">
        <summary id="art-gallery-toggle">
          <span className="eyebrow">
            <Tiki size={18} /> Runner avatars &amp; sticker gallery
          </span>
          <ChevronDown size={16} />
        </summary>
        <div className="dev-body">
          <span className="eyebrow">Animated Maui runner avatars</span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px 6px', justifyItems: 'center', padding: '6px 0 10px' }}>
            {AVATAR_LIST.map((a) => (
              <div key={a.v} style={{ display: 'grid', justifyItems: 'center', gap: 4 }}>
                <RunnerAvatar variant={a.v} size="md" />
                <span className="small" style={{ fontWeight: 700, color: 'var(--ink-2)' }}>
                  {a.label}
                </span>
              </div>
            ))}
          </div>
          <span className="eyebrow">Tropical stickers</span>
          <ArtGallery />
        </div>
      </details>

      <details className="hud set-sec dev">
        <summary id="dev-tools">
          <span className="eyebrow">Developer tools</span>
          <ChevronDown size={16} />
        </summary>
        <div className="dev-body">
          <button
            className="btn sm block"
            onClick={() => {
              sfx('celebrate');
              replaceState(seedDemoWeek4(today), 'Demo Week 4 seeded');
            }}
            id="dev-seed"
          >
            Seed demo Week 4 data
          </button>
          <button
            className="btn sm block danger"
            onClick={() => {
              if (window.confirm('Reset to a blank plan? All logs, moves and holidays will be cleared (you can Undo for 6 s).')) {
                sfx('skip');
                resetBlank();
              }
            }}
            id="dev-reset"
          >
            Reset to blank plan
          </button>
          <p className="small muted num">
            schema v{state.schemaVersion} · {state.workouts.length} sessions · {state.holidays.length} holiday ranges
          </p>
        </div>
      </details>
    </div>
  );
}
