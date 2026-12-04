import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './theme/tokens.css';
import './theme/base.css';
import './theme/vhs.css';
import './theme/fonts';

async function start() {
  // `npm run dev:mock`: answer /api/* in the browser from src/api/mocks. The import is behind a DEV check,
  // so neither the handlers nor the worker reach a production build.
  if (import.meta.env.DEV && import.meta.env.MODE === 'mock') {
    const { network } = await import('virtual:msw');
    const { handlers } = await import('./api/mocks/handlers');
    network.configure({ handlers });
    await network.enable();
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void start();
