import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

/** Ephemeral UI state (which sheet is open, active tab). Never persisted. */

export type Tab = 'today' | 'plan' | 'stats' | 'settings';

interface UiValue {
  tab: Tab;
  setTab: (t: Tab) => void;
  planWeek: number | null;
  setPlanWeek: (w: number | null) => void;
  detailId: string | null;
  openDetail: (id: string | null) => void;
  actionsId: string | null;
  openActions: (id: string | null) => void;
  completeId: string | null;
  openComplete: (id: string | null) => void;
  hudId: string | null;
  /** Per-session heat override carried from Workout Detail into the HUD (undefined = default rule). */
  hudHeat: boolean | undefined;
  openHud: (id: string | null, heat?: boolean) => void;
  setupOpen: boolean;
  openSetup: (open: boolean) => void;
  jamInstrument: 'ukulele' | 'piano' | null;
  openJam: (inst: 'ukulele' | 'piano' | null) => void;
}

const Ctx = createContext<UiValue | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const [tab, setTab] = useState<Tab>('today');
  const [planWeek, setPlanWeek] = useState<number | null>(null);
  const [detailId, openDetail] = useState<string | null>(null);
  const [actionsId, openActions] = useState<string | null>(null);
  const [completeId, openComplete] = useState<string | null>(null);
  const [hud, setHud] = useState<{ id: string | null; heat?: boolean }>({ id: null });
  const hudId = hud.id;
  const hudHeat = hud.heat;
  const openHud = useCallback((id: string | null, heat?: boolean) => setHud({ id, heat }), []);
  const [setupOpen, openSetup] = useState(false);
  const [jamInstrument, openJam] = useState<'ukulele' | 'piano' | null>(null);
  const value = useMemo(
    () => ({ tab, setTab, planWeek, setPlanWeek, detailId, openDetail, actionsId, openActions, completeId, openComplete, hudId, hudHeat, openHud, setupOpen, openSetup, jamInstrument, openJam }),
    [tab, planWeek, detailId, actionsId, completeId, hudId, hudHeat, openHud, setupOpen, jamInstrument],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useUi(): UiValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useUi outside UiProvider');
  return v;
}
