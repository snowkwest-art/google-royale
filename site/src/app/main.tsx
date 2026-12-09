import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import '../styles/fonts.css';
import '../styles/tokens.css';
import '../styles/app.css';
import '../styles/hljs.css';
import { settingsStore } from '../progress/settings';
import { createAppRouter } from './router';
import { installStaleChunkReload } from './staleChunk';
import { applyTheme } from './theme';

installStaleChunkReload();
// Before the first render, so a pinned dark theme does not flash light (Layout keeps it in sync afterwards).
applyTheme(settingsStore.getState().theme);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={createAppRouter()} />
  </StrictMode>,
);
