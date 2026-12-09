import { describe, expect, it } from 'vitest';
import { loadSettings, parseSettings, saveSettings } from '../src/settings/Settings';
import { SETTINGS_STORAGE_KEY } from '../src/constants';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

describe('Settings', () => {
  it('defaults to sound on', () => {
    expect(parseSettings(null)).toEqual({ muted: false });
    expect(loadSettings(null)).toEqual({ muted: false });
  });

  it('round-trips through storage', () => {
    const storage = memoryStorage();
    saveSettings({ muted: true }, storage);
    expect(storage.data.has(SETTINGS_STORAGE_KEY)).toBe(true);
    expect(loadSettings(storage)).toEqual({ muted: true });
  });

  it.each(['', 'not json', 'null', '42', '{"muted":"yes"}', '[]'])('falls back on corrupt data %j', raw => {
    expect(parseSettings(raw)).toEqual({ muted: false });
  });

  it('survives storage that throws (private mode)', () => {
    const broken = {
      getItem: () => { throw new Error('denied'); },
      setItem: () => { throw new Error('denied'); },
    };
    expect(loadSettings(broken)).toEqual({ muted: false });
    expect(() => saveSettings({ muted: true }, broken)).not.toThrow();
  });
});
