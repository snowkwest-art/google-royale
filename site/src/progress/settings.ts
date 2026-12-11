// UI preferences (theme, collapsed sidebar, the "All weeks" block). Separate key, not part of the progress export (ADR-004).
import { useSyncExternalStore } from 'react';
import { browserStorage, type KeyValueStorage } from './storage';

export type Theme = 'system' | 'light' | 'dark';
export interface Settings {
  theme: Theme;
  sidebarCollapsed: boolean;
  weeksOpen: boolean;
  /** Solve mode: [width share of the statement pane, height share of the tests panel] (TASK-005). */
  solveSplit: [number, number];
}

export const SETTINGS_KEY = 'gprep.settings';
export const DEFAULT_SETTINGS: Settings = { theme: 'system', sidebarCollapsed: false, weeksOpen: true, solveSplit: [0.42, 0.35] };

const share = (v: unknown, fallback: number) => (typeof v === 'number' && v >= 0.1 && v <= 0.9 ? v : fallback);

function parse(raw: string | null): Settings {
  try {
    const x = JSON.parse(raw ?? '{}') as Partial<Settings> & { solveSplit?: unknown };
    const split = Array.isArray(x.solveSplit) ? x.solveSplit : [];
    return {
      theme: x.theme === 'light' || x.theme === 'dark' ? x.theme : 'system',
      sidebarCollapsed: x.sidebarCollapsed === true,
      weeksOpen: x.weeksOpen !== false,
      solveSplit: [share(split[0], DEFAULT_SETTINGS.solveSplit[0]), share(split[1], DEFAULT_SETTINGS.solveSplit[1])],
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function createSettingsStore(storage: KeyValueStorage | null) {
  const listeners = new Set<() => void>();
  let state = parse(storage?.getItem(SETTINGS_KEY) ?? null);
  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    set(patch: Partial<Settings>) {
      state = { ...state, ...patch };
      try {
        storage?.setItem(SETTINGS_KEY, JSON.stringify(state));
      } catch {
        // preferences are not worth a banner
      }
      listeners.forEach((l) => l());
    },
  };
}

export const settingsStore = createSettingsStore(typeof window === 'undefined' ? null : browserStorage());
export const useSettings = (): Settings => useSyncExternalStore(settingsStore.subscribe, settingsStore.getState);
