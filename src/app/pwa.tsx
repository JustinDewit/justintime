import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * Service-worker lifecycle (vite-plugin-pwa, registerType: 'prompt').
 * New GitHub Pages build → `needRefresh` → banner → updateServiceWorker(true).
 */

interface PwaValue {
  needRefresh: boolean;
  offlineReady: boolean;
  online: boolean;
  update: () => void;
  dismissUpdate: () => void;
  checkForUpdate: () => Promise<void>;
}

const Ctx = createContext<PwaValue | null>(null);

export function PwaProvider({ children }: { children: ReactNode }) {
  const reg = useRef<ServiceWorkerRegistration | undefined>(undefined);
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, r) {
      reg.current = r;
      // Poll hourly so long-lived installed PWAs notice new deploys.
      if (r) setInterval(() => void r.update().catch(() => {}), 60 * 60 * 1000);
    },
  });
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const [controlled, setControlled] = useState(typeof navigator !== 'undefined' && !!navigator.serviceWorker?.controller);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    const ctl = () => setControlled(true);
    navigator.serviceWorker?.addEventListener('controllerchange', ctl);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
      navigator.serviceWorker?.removeEventListener('controllerchange', ctl);
    };
  }, []);

  const value: PwaValue = {
    needRefresh,
    offlineReady: offlineReady || controlled,
    online,
    update: () => void updateServiceWorker(true),
    dismissUpdate: () => setNeedRefresh(false),
    checkForUpdate: async () => {
      await reg.current?.update();
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePwa(): PwaValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePwa outside PwaProvider');
  return v;
}
