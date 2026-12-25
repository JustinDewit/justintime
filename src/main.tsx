import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Self-hosted island fonts (precached → work offline).
import '@fontsource-variable/fredoka/wght.css';
import '@fontsource-variable/nunito/wght.css';
import '@fontsource/pacifico/latin-400.css';
import './components/water.css';
import './theme/tokens.css';
import './app/app.css';
import { App } from './app/App';
import { PwaProvider } from './app/pwa';
import { StoreProvider } from './app/store';
import { UiProvider } from './app/ui';
import { stripReloadParam } from './lib/appLifecycle';

stripReloadParam();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PwaProvider>
      <StoreProvider>
        <UiProvider>
          <App />
        </UiProvider>
      </StoreProvider>
    </PwaProvider>
  </StrictMode>,
);
