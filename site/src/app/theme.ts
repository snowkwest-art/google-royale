import type { Theme } from '../progress/settings';

/** "system" leaves the colours to prefers-color-scheme; light/dark pin them (NFR-008, styles/tokens.css). */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = theme;
}
