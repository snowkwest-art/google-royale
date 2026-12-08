// After a deploy, an open tab may ask for a chunk whose hash no longer exists (404). Reload once (ADR-007).
const KEY = 'gprep.chunk-reload-at';

export const isChunkLoadError = (e: unknown): boolean =>
  e instanceof Error &&
  /dynamically imported module|Importing a module script failed|error loading dynamically imported|Failed to fetch/i.test(e.message);

export function installStaleChunkReload() {
  window.addEventListener('vite:preloadError', (event) => {
    const last = Number(sessionStorage.getItem(KEY) ?? 0);
    if (Date.now() - last < 60_000) return; // reloaded a minute ago: let the error boundary explain
    sessionStorage.setItem(KEY, String(Date.now()));
    event.preventDefault();
    window.location.reload();
  });
}
