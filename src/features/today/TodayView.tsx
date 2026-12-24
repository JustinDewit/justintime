import { ChevronRight, Play, ThermometerSun, TriangleAlert, X } from 'lucide-react';
import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { RunnerAvatar, type AvatarVariant } from '../../components/RunnerAvatar';
import { WaterBar } from '../../components/Water';
import { KindGlyph, PaceReadout, StatusChip, kindClass } from '../../components/workoutBits';
import {
  WEEKDAY_LONG,
  WEEKDAY_SHORT,
  dayOfMonth,
  diffDays,
  formatDayMonth,
  formatShort,
  planWeekDates,
  planWeekOf,
  weekday,
} from '../../domain/dates';
import { heatSlowdown } from '../../domain/heat';
import { formatDistance, formatDuration } from '../../domain/pace';
import { PHASE_LABEL, PLAN_GOAL_META, planPhase } from '../../domain/plan';
import { computeStats } from '../../domain/stats';
import type { ResolvedWorkout } from '../../domain/resolve';
import { Fire, Hibiscus, Kettlebell, Pineapple } from '../../theme/art';
import { MOODS } from '../../theme/moods';
import { Roadmap } from '../week-board/Roadmap';
import './today.css';

function avatarForWorkout(r: ResolvedWorkout): AvatarVariant {
  if (r.effectiveStatus === 'completed') return 'celebrate';
  if (r.effectiveStatus === 'paused') return 'rest';
  if (r.prescription.kind === 'test') return 'speed';
  return r.prescription.kind;
}

export function TodayView() {
  const { state, resolved, today, suggestion, acceptSuggestion, dismissSuggestion } = useStore();
  const start = state.settings.startDate;
  const goal = state.settings.goal ?? 'vo2max';
  const totalWeeks = state.settings.weeks ?? 8;
  const rawWeek = planWeekOf(start, today);
  const week = Math.min(Math.max(rawWeek, 1), totalWeeks);
  const phase = planPhase(goal, week, totalWeeks);
  const todays = resolved.filter((r) => r.workout.date === today);
  const primary = todays.find((r) => r.effectiveStatus !== 'skipped') ?? todays[0];
  const next = resolved.find((r) => r.workout.date > today && r.effectiveStatus === 'planned');
  const stats = computeStats(resolved, today, start, totalWeeks);
  const ws = stats.weeks[week - 1];
  const mood = primary ? primary.mood : 'rest';
  const weekRatio = ws.targetKm > 0 ? Math.min(1, ws.doneKm / ws.targetKm) : 0;
  const daysToRace = state.settings.raceDate ? diffDays(today, state.settings.raceDate) : null;

  return (
    <div className="view today-view">
      <section className="today-date rise" aria-label="Date">
        <div>
          <div className="eyebrow">
            {rawWeek < 1
              ? `Starts in ${diffDays(today, start)} days`
              : rawWeek > totalWeeks
                ? 'Plan complete!'
                : `${PLAN_GOAL_META[goal].short} · W${week}/${totalWeeks} · ${PHASE_LABEL[phase]}`}
          </div>
          <h1 className="today-dow">{WEEKDAY_LONG[weekday(today)]}</h1>
          <p className="today-tag">
            {daysToRace && daysToRace > 0 ? `${Math.ceil(daysToRace / 7)} wks to race day · ${MOODS[mood].tagline}` : MOODS[mood].tagline}
          </p>
        </div>
        <div className="today-dm num">
          <span>{dayOfMonth(today)}</span>
          <small>{formatDayMonth(today).split(' ')[1]}</small>
        </div>
      </section>

      {primary ? <TodayHero r={primary} /> : <RestHero next={next} />}

      <section className="week-water hud sm rise" aria-label="Weekly water progress">
        <div className="week-water-head">
          <span className="eyebrow">
            Week {week} lagoon · {Math.round(weekRatio * 100)}%
          </span>
          <span className="num week-water-km">
            {ws.doneKm} / {ws.targetKm} km
            <span className="week-streak">
              <Fire size={16} /> {stats.streak}
            </span>
          </span>
        </div>
        <WaterBar value={weekRatio} height={18} label={`Week ${week}: ${ws.doneKm} of ${ws.targetKm} km`} />
      </section>

      {suggestion && (
        <div className="suggest hud sm rise" role="note">
          <Pineapple size={28} className="sticker suggest-ico" />
          <p>{suggestion.message}</p>
          <div className="suggest-actions">
            <button className="btn sm pineapple" onClick={acceptSuggestion} id="suggest-apply">
              Apply to {suggestion.affected}
            </button>
            <button className="icon-btn" onClick={dismissSuggestion} aria-label="Dismiss suggestion" id="suggest-dismiss">
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      <section className="today-week" aria-labelledby="this-week-h">
        <div className="section-head">
          <h2 id="this-week-h" className="eyebrow">
            <Hibiscus size={18} /> This week
          </h2>
          <span className="num muted small">
            {ws.doneKm} / {ws.targetKm} km · streak {stats.streak}
          </span>
        </div>
        <WeekStrip week={week} />
      </section>

      <section aria-labelledby="roadmap-h">
        <div className="section-head">
          <h2 id="roadmap-h" className="eyebrow">
            {totalWeeks}-week roadmap
          </h2>
        </div>
        <Roadmap activeWeek={week} />
      </section>
    </div>
  );
}

function TodayHero({ r }: { r: ResolvedWorkout }) {
  const { state, warnings } = useStore();
  const { openDetail, openHud } = useUi();
  const p = r.prescription;
  const heat = state.prefs.heatGlobal ? heatSlowdown(state.prefs.heat) : null;
  const warn = warnings.get(r.workout.id)?.[0];
  const muted = r.effectiveStatus === 'skipped' || r.effectiveStatus === 'paused';
  return (
    <article className={`hero hud rise ${kindClass(p.kind)}${muted ? ' is-muted' : ''}`} aria-label="Today's workout">
      <div className="hero-avatar">
        <RunnerAvatar variant={avatarForWorkout(r)} size="lg" />
      </div>
      <div className="hero-top">
        <span className="chip hero-kind">
          <KindGlyph kind={p.kind} size="sm" /> {p.kind === 'test' ? 'Race / Test' : p.kind}
        </span>
        <StatusChip r={r} />
      </div>
      <h2 className="hero-title">{p.title}</h2>
      <div className="hero-metric num">{p.headline}</div>
      <div className="hero-meta">
        <div>
          <span className="eyebrow">Target</span>
          <PaceReadout pace={p.primaryPace} treadmill={state.prefs.treadmill} effortMode={heat?.effortMode} zone={p.zone} />
        </div>
        <div>
          <span className="eyebrow">Zone</span>
          <span className="num hero-zone">
            {p.zone}
            {p.hr ? ` · ${p.hr.low}–${p.hr.high}` : ''}
          </span>
        </div>
        <div>
          <span className="eyebrow">Est.</span>
          <span className="num hero-zone">
            {formatDistance(p.totalDistanceM)} · {formatDuration(p.totalDurationSec)}
          </span>
        </div>
      </div>
      {heat && heat.slowdown > 0 && (
        <p className="hero-note">
          <ThermometerSun size={15} /> {heat.label}
        </p>
      )}
      {warn && (
        <p className="hero-note warn">
          <TriangleAlert size={15} /> {warn}
        </p>
      )}
      <div className="hero-actions">
        <button className="btn pineapple" onClick={() => openHud(r.workout.id)} disabled={muted} id="hero-start">
          <Play size={16} /> Start guided
        </button>
        <button className="btn coconut" onClick={() => openDetail(r.workout.id)} id="hero-open">
          Details <ChevronRight size={16} />
        </button>
      </div>
    </article>
  );
}

function RestHero({ next }: { next?: ResolvedWorkout }) {
  const { openDetail } = useUi();
  return (
    <article className="hero hud rise k-rest" aria-label="Rest day">
      <div className="hero-avatar">
        <RunnerAvatar variant="rest" size="lg" />
      </div>
      <div className="hero-top">
        <span className="chip hero-kind">
          <KindGlyph kind="rest" size="sm" /> Beach Day
        </span>
      </div>
      <h2 className="hero-title">Rest Day · Aloha</h2>
      <p className="hero-rest-copy">Adaptation happens now. Kick back, hydrate, or take an easy 20-min beach walk.</p>
      {next && (
        <button className="hero-next" onClick={() => openDetail(next.workout.id)} id="hero-next">
          <span className="eyebrow">Next up · {formatShort(next.workout.date)}</span>
          <span className="hero-next-row">
            <KindGlyph kind={next.prescription.kind} size="sm" />
            <strong>{next.prescription.title}</strong>
            <span className="num">{next.prescription.headline}</span>
            <ChevronRight size={16} />
          </span>
        </button>
      )}
    </article>
  );
}

/** Swipeable 7-day strip for the given plan week. */
export function WeekStrip({ week }: { week: number }) {
  const { state, resolved, today } = useStore();
  const { openDetail } = useUi();
  const dates = planWeekDates(state.settings.startDate, week);
  return (
    <div className="week-strip" role="list">
      {dates.map((d) => {
        const rs = resolved.filter((r) => r.workout.date === d);
        const r = rs.find((x) => x.effectiveStatus !== 'skipped') ?? rs[0];
        const gym = state.settings.gymDays.includes(weekday(d));
        const kind = r ? r.prescription.kind : 'rest';
        const muted = r && (r.effectiveStatus === 'skipped' || r.effectiveStatus === 'paused');
        return (
          <div role="listitem" key={d} className="ws-item">
            <button
              className={`ws-card ${kindClass(kind)}${d === today ? ' is-today' : ''}${d < today ? ' is-past' : ''}${muted ? ' is-muted' : ''}${r?.effectiveStatus === 'completed' ? ' is-done' : ''}`}
              onClick={() => r && openDetail(r.workout.id)}
              disabled={!r}
              id={`strip-${d}`}
              aria-label={`${formatShort(d)}: ${r ? r.prescription.title : 'Rest'}`}
            >
              <span className="ws-day">
                <span>{WEEKDAY_SHORT[weekday(d)]}</span>
                <span className="num">{dayOfMonth(d)}</span>
              </span>
              <KindGlyph kind={kind} />
              <span className="ws-title">{r ? r.prescription.title.split(' · ')[0] : 'Rest'}</span>
              <span className="ws-metric num">{r ? r.prescription.headline : 'Aloha'}</span>
              {gym && (
                <span className="ws-gym">
                  <Kettlebell size={13} /> GYM
                </span>
              )}
              {rs.length > 1 && <span className="ws-more num">+{rs.length - 1}</span>}
            </button>
          </div>
        );
      })}
    </div>
  );
}
