import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  adaptationSuggestion,
  applyAdaptation,
  createInitialState,
  generatePlan,
  nowIso,
  PLAN_GOAL_META,
  resolveAll,
  scheduleWarnings,
  todayISO,
  warningsFor,
  type AdaptationSuggestion,
  type AppState,
  type HolidayRange,
  type ISODate,
  type PlanSettings,
  type Prefs,
  type ResolvedWorkout,
  type Workout,
} from '../domain';
import { heatDefaultOn } from '../domain/heat';
import { repository, requestPersistence, type PersistStatus } from '../storage';
import { sfx } from '../theme/sound';

/**
 * App store: React context over the pure domain + PlanRepository.
 * Every schedule mutation goes through `act()` which snapshots for 1-tap Undo.
 */

export interface ToastMsg {
  id: number;
  message: string;
  warning?: string;
  undo: boolean;
}

interface StoreValue {
  state: AppState;
  today: ISODate;
  resolved: ResolvedWorkout[];
  byId: Map<string, ResolvedWorkout>;
  warnings: Map<string, string[]>;
  persist: PersistStatus;
  toast: ToastMsg | null;
  resetNotice: string | null;
  suggestion: AdaptationSuggestion | null;
  act: (label: string, fn: (ws: Workout[], now: string) => Workout[], focusId?: string) => void;
  setPrefs: (patch: Partial<Prefs>) => void;
  setHolidays: (label: string, fn: (hs: HolidayRange[], now: string) => HolidayRange[]) => void;
  applyPlan: (settings: PlanSettings, keepProgress: boolean) => void;
  replaceState: (s: AppState, label: string) => void;
  resetBlank: () => void;
  resetDefaultsInMemory: (notice?: string) => void;
  dismissResetNotice: () => void;
  undo: () => void;
  notify: (message: string, warning?: string) => void;
  dismissToast: () => void;
  acceptSuggestion: () => void;
  dismissSuggestion: () => void;
}

const Ctx = createContext<StoreValue | null>(null);

export const UNDO_MS = 6000;

function useToday(): ISODate {
  const [today, setToday] = useState(todayISO());
  useEffect(() => {
    const tick = () => setToday(todayISO());
    const id = window.setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return today;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [persist, setPersist] = useState<PersistStatus>('standard');
  const [toast, setToast] = useState<ToastMsg | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const prev = useRef<AppState | null>(null);
  const skipSaveForState = useRef<AppState | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const loaded = useRef(false);
  const today = useToday();

  useEffect(() => {
    repository
      .load()
      .then((s) => {
        setState(s ?? createInitialState());
        loaded.current = true;
      })
      .catch(() => {
        setState(createInitialState());
        loaded.current = true;
      });
    requestPersistence().then(setPersist);
    return repository.subscribe?.((s) => setState(s));
  }, []);

  useEffect(() => {
    if (!state || !loaded.current) return;
    if (skipSaveForState.current === state) return;
    skipSaveForState.current = null;
    void repository.save(state);
  }, [state]);

  const showToast = useCallback((message: string, warning: string | undefined, undo: boolean) => {
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, warning, undo });
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
      if (undo) prev.current = null;
    }, UNDO_MS);
  }, []);

  const ctx = useMemo(
    () => (state ? { holidays: state.holidays, calibration: state.settings.calibration, heat: heatDefaultOn(state.prefs) ? state.prefs.heat : undefined } : null),
    [state],
  );

  const resolved = useMemo(() => (state && ctx ? resolveAll(state.workouts, ctx) : []), [state, ctx]);
  const byId = useMemo(() => new Map(resolved.map((r) => [r.workout.id, r])), [resolved]);
  const warnings = useMemo(() => (state ? scheduleWarnings(resolved, state.settings.gymDays) : new Map()), [resolved, state]);
  const suggestion = useMemo(
    () => (state ? adaptationSuggestion(state.workouts, state.prefs.dismissedSuggestions, today) : null),
    [state, today],
  );

  const commit = useCallback(
    (next: AppState, label: string, warning?: string) => {
      setState((cur) => {
        prev.current = cur;
        return next;
      });
      showToast(label, warning, true);
    },
    [showToast],
  );

  const act = useCallback<StoreValue['act']>(
    (label, fn, focusId) => {
      if (!state) return;
      const workouts = fn(state.workouts, nowIso());
      const next = { ...state, workouts };
      let warning: string | undefined;
      if (focusId) {
        const rs = resolveAll(workouts, { holidays: state.holidays, calibration: state.settings.calibration });
        const t = rs.find((r) => r.workout.id === focusId);
        if (t) warning = warningsFor(t, t.workout.date, rs, state.settings.gymDays)[0];
      }
      commit(next, label, warning);
    },
    [state, commit],
  );

  const value = useMemo<StoreValue | null>(() => {
    if (!state) return null;
    return {
      state,
      today,
      resolved,
      byId,
      warnings,
      persist,
      toast,
      resetNotice,
      suggestion,
      act,
      setPrefs: (patch) => setState((s) => (s ? { ...s, prefs: { ...s.prefs, ...patch } } : s)),
      setHolidays: (label, fn) => commit({ ...state, holidays: fn(state.holidays, nowIso()) }, label),
      applyPlan: (settings, keepProgress) => {
        const now = nowIso();
        const s2 = { ...settings, updatedAt: now };
        let workouts = generatePlan(s2);
        if (keepProgress) {
          workouts = workouts.map((w) => {
            const old = state.workouts.find((o) => o.week === w.week && o.slot === w.slot && o.status !== 'planned');
            return old ? { ...w, status: old.status, completion: old.completion, date: old.status === 'completed' ? old.date : w.date } : w;
          });
        }
        commit(
          { ...state, onboarded: true, settings: s2, workouts },
          keepProgress ? `${s2.weeks}-wk ${PLAN_GOAL_META[s2.goal].short} updated · logs kept` : `Fresh ${s2.weeks}-week ${PLAN_GOAL_META[s2.goal].short} plan created!`,
        );
      },
      replaceState: (s, label) => commit(s, label),
      resetBlank: () => {
        const blank = createInitialState();
        commit({ ...blank, onboarded: false }, 'Reset to blank plan');
      },
      resetDefaultsInMemory: (notice) => {
        const fresh = createInitialState();
        skipSaveForState.current = fresh;
        prev.current = null;
        window.clearTimeout(toastTimer.current);
        setToast(null);
        setState(fresh);
        setResetNotice(notice ?? null);
      },
      dismissResetNotice: () => setResetNotice(null),
      undo: () => {
        if (prev.current) {
          setState(prev.current);
          prev.current = null;
          window.clearTimeout(toastTimer.current);
          setToast(null);
          showToast('Undone', undefined, false);
        }
      },
      notify: (message, warning) => showToast(message, warning, false),
      dismissToast: () => {
        window.clearTimeout(toastTimer.current);
        setToast(null);
      },
      acceptSuggestion: () => {
        if (!suggestion) return;
        sfx('save');
        const now = nowIso();
        commit(
          {
            ...state,
            workouts: applyAdaptation(state.workouts, suggestion.deltaSec, today, now),
            prefs: { ...state.prefs, dismissedSuggestions: [...state.prefs.dismissedSuggestions, suggestion.id] },
          },
          `Speed paces ${suggestion.deltaSec > 0 ? 'eased' : 'sharpened'} ${Math.abs(suggestion.deltaSec)} s/km`,
        );
      },
      dismissSuggestion: () => {
        if (!suggestion) return;
        setState({ ...state, prefs: { ...state.prefs, dismissedSuggestions: [...state.prefs.dismissedSuggestions, suggestion.id] } });
      },
    };
  }, [state, today, resolved, byId, warnings, persist, toast, resetNotice, suggestion, act, commit, showToast]);

  if (!value) return <div className="boot" aria-busy="true" />;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore outside StoreProvider');
  return v;
}
