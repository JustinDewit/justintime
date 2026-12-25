import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';
import { APP_ID } from './src/config';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
const build = (process.env.GITHUB_SHA ?? 'local').slice(0, 7);

/**
 * GitHub Pages serves this repo from /<repo>/. `base`, manifest `start_url`
 * and `scope` MUST stay aligned or installed PWAs 404 offline.
 * Override with BASE_PATH=/ for a root domain / custom domain deploy.
 */
const base = process.env.BASE_PATH ?? `/${APP_ID}/`;

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(`${pkg.version}+${build}`),
  },
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: base,
        name: 'JustInTime — Running Trainer',
        short_name: 'JustInTime',
        description: 'Offline-first running trainer for VO2 Max, Half & Full Marathon, and Maintain plans (4–52 weeks) — Maui Training Club edition.',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fff4dc',
        theme_color: '#8fe3ff',
        categories: ['health', 'fitness', 'sports'],
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,webmanifest}'],
      },
    }),
  ],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
  },
});
