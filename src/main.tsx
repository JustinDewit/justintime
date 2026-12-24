import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/chakra-petch/latin-400.css';
import '@fontsource/chakra-petch/latin-500.css';
import '@fontsource/chakra-petch/latin-600.css';
import '@fontsource/chakra-petch/latin-700.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-600.css';
import './theme/tokens.css';
import './app/app.css';
import { App } from './app/App';
import { PwaProvider } from './app/pwa';
import { StoreProvider } from './app/store';
import { UiProvider } from './app/ui';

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
