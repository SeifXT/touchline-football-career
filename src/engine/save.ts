import { GAME_CONFIG } from '../config/gameConfig';
import type { CareerState, SaveEnvelope } from './types';

type Migrator = (raw: unknown) => unknown;

// Registry of schema migrations from version -> version + 1
const MIGRATIONS: Record<number, Migrator> = {
  // Future versions register here, e.g. 1: (s) => ({ ...s, newField: defaultVal })
};

export function serializeSave(state: CareerState): string {
  const envelope: SaveEnvelope = {
    format: GAME_CONFIG.saveFormat,
    version: GAME_CONFIG.saveVersion,
    savedAt: new Date().toISOString(),
    state,
  };
  return JSON.stringify(envelope);
}

export function migrateSaveEnvelope(raw: unknown): SaveEnvelope {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Save data is not a valid JSON object.');
  }
  const obj = raw as Partial<SaveEnvelope>;
  if (obj.format !== GAME_CONFIG.saveFormat) {
    throw new Error('Unrecognised save format.');
  }
  let version = typeof obj.version === 'number' ? obj.version : 0;
  if (version < 1 || version > GAME_CONFIG.saveVersion) {
    throw new Error(`Unsupported save version (${version}).`);
  }
  let state: unknown = obj.state;
  while (version < GAME_CONFIG.saveVersion) {
    const fn = MIGRATIONS[version];
    if (!fn) throw new Error(`Missing migration path from version ${version}.`);
    state = fn(state);
    version += 1;
  }
  if (!state || typeof state !== 'object' || !('player' in state) || !('world' in state)) {
    throw new Error('Save payload is corrupted or incomplete.');
  }
  return {
    format: GAME_CONFIG.saveFormat,
    version,
    savedAt: typeof obj.savedAt === 'string' ? obj.savedAt : new Date().toISOString(),
    state: state as CareerState,
  };
}

export function parseSaveJson(jsonText: string): CareerState {
  const parsed = JSON.parse(jsonText);
  return migrateSaveEnvelope(parsed).state;
}

export function saveToLocalStorage(state: CareerState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(GAME_CONFIG.storageKey, serializeSave(state));
  } catch {
    // Storage quota or private browsing fallback — fail gracefully without breaking play
  }
}

export function loadFromLocalStorage(): CareerState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const text = window.localStorage.getItem(GAME_CONFIG.storageKey);
    if (!text) return null;
    return parseSaveJson(text);
  } catch {
    return null;
  }
}

export function clearLocalStorage(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(GAME_CONFIG.storageKey);
  } catch {
    // Ignore
  }
}
