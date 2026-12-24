import {
  CalendarRange,
  ChevronDown,
  Database,
  Download,
  FlaskConical,
  HardDriveDownload,
  MonitorSmartphone,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  SlidersHorizontal,
  ThermometerSun,
  Upload,
} from 'lucide-react';
import { useRef } from 'react';
import { usePwa } from '../../app/pwa';
import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { Switch } from '../../components/controls';
import { WEEKDAY_SHORT, formatShort } from '../../domain/dates';
import { buildIcs } from '../../integrations/calendar/icsExport';
import { deliverFile } from '../../lib/deliver';
import { exportBackup, importBackupFile, persistLabel, seedDemoWeek4 } from '../../storage';
import { HeatAdjuster } from '../workout-detail/HeatAdjuster';
import './settings.css';

export function SettingsView() {
  const { state, setPrefs, persist, resolved, replaceState, resetBlank, notify, today } = useStore();
  const { openSetup } = useUi();
  const pwa = usePwa();
  const fileRef = useRef<HTMLInputElement>(null);
  const s = state.settings;
  const p = state.prefs;

  const onImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      const next = await importBackupFile(f);
      replaceState(next, `Backup restored · ${next.workouts.length} sessions`);
    } catch (err) {
      notify('Import failed', (err as Error).message);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="view settings-view">
      <h1 className="view-title rise">Settings</h1>

      <section className="hud set-sec" aria-labelledby="set-plan">
        <h2 id="set-plan" className="eyebrow">
          <SlidersHorizontal size={13} /> Plan
        </h2>
        <dl className="kv num">
          <div>
            <dt>Start</dt>
            <dd>{formatShort(s.startDate)}</dd>
          </div>
          <div>
            <dt>Days</dt>
            <dd>
              Speed {WEEKDAY_SHORT[s.trainingDays.speed]} · Easy {WEEKDAY_SHORT[s.trainingDays.easy]} · Long {WEEKDAY_SHORT[s.trainingDays.long]}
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
        <button className="btn block" onClick={() => openSetup(true)} id="set-edit-plan">
          Edit plan & calibration
        </button>
      </section>

      <section className="hud set-sec" aria-labelledby="set-display">
        <h2 id="set-display" className="eyebrow">
          <MonitorSmartphone size={13} /> Display & training
        </h2>
        <Switch
          id="set-battery"
          checked={p.batterySaver}
          onChange={(v) => setPrefs({ batterySaver: v })}
          label="Battery saver · outdoor high-contrast"
          hint="Freezes the animated backdrop, removes blur, boosts contrast for sunlight"
        />
        <Switch id="set-treadmill" checked={p.treadmill} onChange={(v) => setPrefs({ treadmill: v })} label="Treadmill mode" hint="Show km/h alongside min/km everywhere" />
        <Switch id="set-beeps" checked={p.beeps} onChange={(v) => setPrefs({ beeps: v })} label="Guided view beeps" hint="Short Web Audio tones on step changes" />
      </section>

      <section className="hud set-sec" aria-labelledby="set-heat">
        <h2 id="set-heat" className="eyebrow">
          <ThermometerSun size={13} /> Heat adjuster (global)
        </h2>
        <HeatAdjuster enabled={p.heatGlobal} onToggle={(v) => setPrefs({ heatGlobal: v })} />
      </section>

      <section className="hud set-sec" aria-labelledby="set-data">
        <h2 id="set-data" className="eyebrow">
          <Database size={13} /> Storage & backup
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
              if (r !== 'cancelled') notify(r === 'shared' ? 'Backup shared' : 'Backup downloaded');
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
        <button className="btn sm block" onClick={() => deliverFile(buildIcs(resolved), 'justintime-8-week-plan.ics', 'text/calendar')} id="set-ics">
          <CalendarRange size={14} /> Full 8-week plan .ics
        </button>
        <p className="small muted">Backups share straight to Drive/Files on Android; desktop downloads a file. Data never leaves your device otherwise.</p>
      </section>

      <section className="hud set-sec" aria-labelledby="set-app">
        <h2 id="set-app" className="eyebrow">
          <HardDriveDownload size={13} /> App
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
        <button
          className="btn sm block"
          onClick={async () => {
            await pwa.checkForUpdate();
            notify(pwa.needRefresh ? 'Update available' : 'Checked for updates');
          }}
          id="set-check-update"
        >
          <RefreshCw size={14} /> Check for update
        </button>
      </section>

      <details className="hud set-sec dev">
        <summary id="dev-tools">
          <span className="eyebrow">
            <FlaskConical size={13} /> Developer tools
          </span>
          <ChevronDown size={16} />
        </summary>
        <div className="dev-body">
          <button className="btn sm block" onClick={() => replaceState(seedDemoWeek4(today), 'Demo Week 4 seeded')} id="dev-seed">
            Seed demo Week 4 data
          </button>
          <button
            className="btn sm block danger"
            onClick={() => {
              if (window.confirm('Reset to a blank plan? All logs, moves and holidays will be cleared (you can Undo for 6 s).')) resetBlank();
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
