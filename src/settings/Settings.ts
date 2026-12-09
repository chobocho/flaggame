import { SETTINGS_STORAGE_KEY } from '../constants';

export interface Settings {
  /** Silences BGM, sound effects and the spoken commands. */
  muted: boolean;
}

const DEFAULTS: Settings = { muted: false };

/** Minimal Storage surface so tests (and private-mode browsers that throw on
 *  access) can be handled uniformly. */
type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStorage(): StorageLike | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null; // access itself can throw when storage is blocked
  }
}

/** Parse persisted settings defensively: unknown/corrupt data → defaults. */
export function parseSettings(raw: string | null): Settings {
  if (!raw) return { ...DEFAULTS };
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return { ...DEFAULTS };
    const muted = (data as Record<string, unknown>).muted;
    return { muted: typeof muted === 'boolean' ? muted : DEFAULTS.muted };
  } catch {
    return { ...DEFAULTS };
  }
}

export function loadSettings(storage: StorageLike | null = defaultStorage()): Settings {
  try {
    return parseSettings(storage?.getItem(SETTINGS_STORAGE_KEY) ?? null);
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(settings: Settings, storage: StorageLike | null = defaultStorage()): void {
  try {
    storage?.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Quota / privacy mode — the setting simply won't persist.
  }
}
