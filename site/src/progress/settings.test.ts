import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, SETTINGS_KEY, createSettingsStore } from './settings';

const storage = (raw: string | null) => {
  const data = new Map<string, string>(raw === null ? [] : [[SETTINGS_KEY, raw]]);
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: () => {}, data };
};

describe('settings store', () => {
  it('falls back to defaults on missing or broken data', () => {
    expect(createSettingsStore(storage(null)).getState()).toEqual(DEFAULT_SETTINGS);
    expect(createSettingsStore(storage('{bad')).getState()).toEqual(DEFAULT_SETTINGS);
    expect(createSettingsStore(storage('{"theme":"neon"}')).getState()).toEqual(DEFAULT_SETTINGS);
  });

  it('saves a patch', () => {
    const s = storage(null);
    const store = createSettingsStore(s);
    store.set({ theme: 'dark' });
    expect(store.getState()).toEqual({ theme: 'dark', sidebarCollapsed: false, weeksOpen: true, solveSplit: [0.42, 0.35] });
    expect(JSON.parse(s.data.get(SETTINGS_KEY)!)).toEqual({ theme: 'dark', sidebarCollapsed: false, weeksOpen: true, solveSplit: [0.42, 0.35] });
  });

  it('keeps a valid split and repairs a broken one', () => {
    expect(createSettingsStore(storage('{"solveSplit":[0.5,0.3]}')).getState().solveSplit).toEqual([0.5, 0.3]);
    expect(createSettingsStore(storage('{"solveSplit":[5,"x"]}')).getState().solveSplit).toEqual([0.42, 0.35]);
    expect(createSettingsStore(storage('{"solveSplit":7}')).getState().solveSplit).toEqual([0.42, 0.35]);
  });
});
