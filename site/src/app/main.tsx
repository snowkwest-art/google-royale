import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import '../styles/tokens.css';
import '../styles/app.css';
import '../styles/hljs.css';
import { createAppRouter } from './router';
import { installStaleChunkReload } from './staleChunk';

installStaleChunkReload();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={createAppRouter()} />
  </StrictMode>,
);
