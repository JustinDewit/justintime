/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

/** Injected by vite.config.ts `define`. */
declare const __APP_VERSION__: string;

interface Window {
  /** Injected by vite-plugin-pwa (injectManifest) into src/sw.ts. */
  __WB_MANIFEST: Array<string | { url: string; revision: string | null }>;
}
