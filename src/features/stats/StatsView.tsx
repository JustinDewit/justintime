import type { ReactNode } from 'react';
import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { RunnerAvatar } from '../../components/RunnerAvatar';
import { WaterColumn } from '../../components/Water';
import { KindGlyph } from '../../components/workoutBits';
import { formatShort, planWeekOf } from '../../domain/dates';
import { computeStats } from '../../domain/stats';
import { Fire, Flipflops, Footprints, Hammock, Shaka, Surfboard } from '../../theme/art';
import './stats.css';

const FEEL = { easy: 'Too easy', right: 'Just right', hard: 'Too hard' } as const;

export function StatsView() {
  const { state, resolved, today } = useStore();
  const { openDetail } = useUi();
  const totalWeeks = state.settings.weeks ?? 8;
  const st = computeStats(resolved, today, state.settings.startDate, totalWeeks);
  const currentWeek = planWeekOf(state.settings.startDate, today);
  const maxKm = Math.max(...st.weeks.map((w) => Math.max(w.targetKm, w.doneKm)), 1);
  const scrollable = totalWeeks > 8;
  const log = resolved.filter((r) => r.effectiveStatus === 'completed').sort((a, b) => (a.workout.date < b.workout.date ? 1 : -1));

  return (
    <div className="view stats-view">
      <h1 className="view-title rise">
        <RunnerAvatar variant={st.completed > 0 ? 'celebrate' : 'welcome'} size="sm" /> Island Stats
      </h1>
      <div className="stat-grid rise">
        <Stat icon={<Fire size={20} />} label="Streak" value={st.streak} unit="runs" hot />
        <Stat icon={<Footprints size={20} />} label="Total" value={st.totalKm} unit="km" />
        <Stat icon={<Shaka size={20} />} label="Done" value={st.completed} unit={`/ ${state.workouts.length}`} />
        <Stat icon={<Flipflops size={20} />} label="Skipped" value={st.skipped} />
        <Stat icon={<Hammock size={20} />} label="Holiday" value={st.paused} unit="paused" />
        <Stat icon={<Surfboard size={20} />} label="VO2 base" value={state.settings.calibration.vo2max} />
      </div>

      <section className="hud weeks-chart" aria-labelledby="wk-h">
        <h2 id="wk-h" className="eyebrow">
          Weekly km · tide gauge ({totalWeeks} wks)
        </h2>
        <div className={`bars${scrollable ? ' is-scroll' : ''}`} role="list">
          {st.weeks.map((w) => (
            <div key={w.week} className={`bar-col${w.week === currentWeek ? ' now' : ''}`} role="listitem" aria-label={`Week ${w.week}: ${w.doneKm} of ${w.targetKm} km`}>
              <div className="bar-track">
                <WaterColumn value={w.doneKm / maxKm} target={w.targetKm / maxKm} label={`Week ${w.week}: ${w.doneKm} of ${w.targetKm} km`} />
                {w.doneKm > 0 && (
                  <span className="num bar-val" style={{ bottom: `calc(${(w.doneKm / maxKm) * 100}% + 5px)` }}>
                    {w.doneKm}
                  </span>
                )}
              </div>
              <span className="num bar-lbl">W{w.week}</span>
              {w.paused > 0 && <span className="bar-paused" title="Holiday paused" />}
            </div>
          ))}
        </div>
        <div className="legend">
          <span>
            <i className="lg-target" /> Target tide
          </span>
          <span>
            <i className="lg-done" /> Completed
          </span>
        </div>
      </section>

      <section className="log-list" aria-labelledby="log-h">
        <h2 id="log-h" className="eyebrow">
          Session log
        </h2>
        {log.length === 0 && <p className="muted small">Complete a run to start your island logbook.</p>}
        {log.map((r) => (
          <button key={r.workout.id} className="log-row" onClick={() => openDetail(r.workout.id)} id={`log-${r.workout.id}`}>
            <KindGlyph kind={r.prescription.kind} size="sm" />
            <span className="log-main">
              <strong>{r.prescription.title}</strong>
              <span className="muted small">
                {formatShort(r.workout.date)}
                {r.workout.completion?.feel ? ` · ${FEEL[r.workout.completion.feel]}` : ''}
                {r.workout.completion?.note ? ` · “${r.workout.completion.note}”` : ''}
              </span>
            </span>
            <span className="num log-km">
              {r.workout.completion?.distanceKm ?? (r.prescription.totalDistanceM / 1000).toFixed(1)} km
              {r.workout.completion?.avgHr ? <small>{r.workout.completion.avgHr} bpm</small> : null}
            </span>
          </button>
        ))}
      </section>
    </div>
  );
}

function Stat({ icon, label, value, unit, hot }: { icon: ReactNode; label: string; value: number | string; unit?: string; hot?: boolean }) {
  return (
    <div className={`stat hud sm${hot ? ' hot' : ''}`}>
      <span className="eyebrow stat-label">
        {icon} {label}
      </span>
      <span className="num stat-val">
        {value}
        {unit && <small> {unit}</small>}
      </span>
    </div>
  );
}
