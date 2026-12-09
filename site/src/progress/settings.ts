// UI preferences (theme, collapsed sidebar, the "All weeks" block). Separate key, not part of the progress export (ADR-004).
import { useSyncExternalStore } from 'react';
import { browserStorage, type KeyValueStorage } from './store';

export type Theme = 'system' | 'light' | 'dark';
export interface Settings { theme: Theme; sidebarCollapsed: boolean; weeksOpen: boolean }

export const SETTINGS_KEY = 'gprep.settings';
export const DEFAULT_SETTINGS: Settings = { theme: 'system', sidebarCollapsed: false, weeksOpen: true };

function parse(raw: string | null): Settings {
  try {
    const x = JSON.parse(raw ?? '{}') as Partial<Settings>;
    return {
      theme: x.theme === 'light' || x.theme === 'dark' ? x.theme : 'system',
      sidebarCollapsed: x.sidebarCollapsed === true,
      weeksOpen: x.weeksOpen !== false,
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
