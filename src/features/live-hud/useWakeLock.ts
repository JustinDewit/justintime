import { useEffect, useRef, useState } from 'react';

export type WakeStatus = 'idle' | 'active' | 'unsupported' | 'denied';

type Sentinel = { released: boolean; release: () => Promise<void>; addEventListener: (t: 'release', cb: () => void) => void };
type WakeNav = Navigator & { wakeLock?: { request: (t: 'screen') => Promise<Sentinel> } };

/** Screen Wake Lock with auto re-acquire after the tab becomes visible again. */
export function useWakeLock(enabled: boolean): WakeStatus {
  const [status, setStatus] = useState<WakeStatus>('idle');
  const sentinel = useRef<Sentinel | null>(null);

  useEffect(() => {
    const nav = navigator as WakeNav;
    if (!enabled) return;
    if (!nav.wakeLock) {
      setStatus('unsupported');
      return;
    }
    let cancelled = false;
    const acquire = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const s = await nav.wakeLock!.request('screen');
        if (cancelled) {
          void s.release();
          return;
        }
        sentinel.current = s;
        setStatus('active');
        s.addEventListener('release', () => !cancelled && setStatus('idle'));
      } catch {
        setStatus('denied');
      }
    };
    const onVis = () => {
      if (document.visibilityState === 'visible' && (!sentinel.current || sentinel.current.released)) void acquire();
    };
    void acquire();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      void sentinel.current?.release().catch(() => {});
      sentinel.current = null;
    };
  }, [enabled]);

  return status;
}
