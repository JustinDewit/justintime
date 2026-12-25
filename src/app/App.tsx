import { WifiOff } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { usePwa } from './pwa';
import { useStore } from './store';
import { useUi, type Tab } from './ui';
import { AlohaSplash } from '../components/AlohaSplash';
import { Toast } from '../components/Toast';
import { ActionMenu } from '../features/week-board/ActionMenu';
import { CompleteSheet } from '../features/workout-detail/CompleteSheet';
import { LiveHud } from '../features/live-hud/LiveHud';
import { Onboarding, PlanSetupSheet } from '../features/plan-setup/PlanSetup';
import { PlanView } from '../features/week-board/PlanView';
import { SettingsView } from '../features/settings/SettingsView';
import { StatsView } from '../features/stats/StatsView';
import { TodayView } from '../features/today/TodayView';
import { WorkoutDetail } from '../features/workout-detail/WorkoutDetail';
import { Hibiscus, Pineapple, Sun, Surfboard, Ukulele } from '../theme/art';
import { IslandScene } from '../theme/IslandScene';
import { MOODS } from '../theme/moods';
import { sfx, useGlobalAudioUnlock, useSoundPrefsSync, useWelcomeTune } from '../theme/sound';
import type { Mood } from '../domain/types';

const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: 'today', label: 'Today', icon: <Sun size={26} /> },
  { id: 'plan', label: 'Plan', icon: <Surfboard size={26} /> },
  { id: 'stats', label: 'Stats', icon: <Pineapple size={26} /> },
  { id: 'settings', label: 'Settings', icon: <Ukulele size={26} /> },
];

function useReducedMotion(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function App() {
  const { state, resolved, today, byId, notify, resetNotice, dismissResetNotice } = useStore();
  const { tab, setTab, detailId, hudId } = useUi();
  const pwa = usePwa();
  const reduced = useReducedMotion();

  useSoundPrefsSync();
  useGlobalAudioUnlock(state.prefs.sound);
  useWelcomeTune(state.prefs.welcomeTune && state.prefs.sound, {
    suppressResume: Boolean(hudId),
    onWelcomeBack: () => notify('Aloha! Welcome back 🤙'),
  });

  // Mood: the open workout wins, else today's session, else rest.
  const focus = (hudId && byId.get(hudId)) || (detailId && byId.get(detailId)) || resolved.find((r) => r.workout.date === today && r.effectiveStatus !== 'skipped');
  const mood: Mood = focus ? focus.mood : 'rest';
  const lite = state.prefs.batterySaver;

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent', MOODS[mood].accent);
    root.style.setProperty('--accent-2', MOODS[mood].accent2);
    root.style.setProperty('--accent-ink', MOODS[mood].accentInk);
    root.classList.toggle('hc', lite);
    root.classList.toggle('lite', lite || reduced);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', lite ? '#fff4dc' : '#8fe3ff');
  }, [mood, lite, reduced]);

  return (
    <>
      <IslandScene mood={mood} frozen={lite || reduced} />
      <div className="shell">
        <header className="app-header">
          <div className="brand" aria-label="JustInTime">
            <Hibiscus size={26} className="sticker brand-flower" />
            <span className="script brand-script">JustInTime</span>
          </div>
          <div className="header-status">
            {!pwa.online && (
              <span className="chip warn">
                <WifiOff size={12} /> Offline
              </span>
            )}
            {pwa.offlineReady && pwa.online && <span className="chip ok">Offline ready</span>}
            <span className="chip accent">{MOODS[mood].label}</span>
          </div>
        </header>

        {pwa.needRefresh && (
          <div className="update-banner" role="status">
            <button className="update-go" onClick={pwa.update} id="update-banner">
              New island update — Tap to reload
            </button>
            <button className="update-x" onClick={pwa.dismissUpdate} id="update-later">
              Later
            </button>
          </div>
        )}

        {resetNotice && (
          <div className="reset-banner" role="status" id="reset-notice">
            <p className="reset-banner-text">{resetNotice}</p>
            <button type="button" className="reset-banner-x" onClick={dismissResetNotice} id="reset-notice-dismiss">
              Dismiss
            </button>
          </div>
        )}

        <main className="main" id="main">
          {!state.onboarded ? (
            <Onboarding />
          ) : (
            <div key={tab} className="tab-pane">
              {tab === 'today' && <TodayView />}
              {tab === 'plan' && <PlanView />}
              {tab === 'stats' && <StatsView />}
              {tab === 'settings' && <SettingsView />}
            </div>
          )}
        </main>

        {state.onboarded && (
          <nav className="bottom-nav" aria-label="Primary">
            {TABS.map((t) => (
              <button
                key={t.id}
                className={`nav-btn${tab === t.id ? ' active' : ''}`}
                aria-current={tab === t.id ? 'page' : undefined}
                onClick={() => {
                  sfx('nav');
                  setTab(t.id);
                  window.scrollTo({ top: 0 });
                }}
                id={`nav-${t.id}`}
              >
                <span className="nav-ico">{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </nav>
        )}
      </div>

      <AlohaSplash />
      <WorkoutDetail />
      <ActionMenu />
      <CompleteSheet />
      <PlanSetupSheet />
      <LiveHud />
      <Toast />
    </>
  );
}
