// Reads and writes the best score, the settings and the running game in localStorage
// (ARCHITECTURE "Save format"). Every read validates the stored value and removes what it
// cannot use.

import { type GameState, TUNING } from "../core/index.ts";
import { DEFAULT_PALETTE, isPaletteId, type PaletteId } from "./render/palettes.ts";

export const BEST_KEY = "neon-pounce:best";
const BEST_FORMAT = 1;

function removeKey(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage unavailable: nothing to remove.
  }
}

function isValidBest(value: unknown): value is { format: number; score: number } {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    record.format === BEST_FORMAT &&
    typeof record.score === "number" &&
    Number.isFinite(record.score) &&
    record.score >= 0
  );
}

/** The stored best score; 0 when absent or unusable (an unusable value is removed). */
export function loadBest(): number {
  let raw: string | null;
  try {
    raw = localStorage.getItem(BEST_KEY);
  } catch {
    return 0;
  }
  if (raw === null) return 0;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    removeKey(BEST_KEY);
    return 0;
  }
  if (!isValidBest(parsed)) {
    removeKey(BEST_KEY);
    return 0;
  }
  return parsed.score;
}

/** Stores the best score as `{ format: 1, score }`; storage failures are ignored. */
export function saveBest(score: number): void {
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify({ format: BEST_FORMAT, score }));
  } catch {
    // Storage full or unavailable: the best score is not kept.
  }
}

export const SETTINGS_KEY = "neon-pounce:settings";
const SETTINGS_FORMAT = 1;

export type Settings = {
  muted: boolean;
  palette: PaletteId;
  music: boolean;
  effects: boolean;
  /** null: not set, follow the device (used from phase 08). */
  reducedEffects: boolean | null;
  vibration: boolean;
};

type StoredSettings = Record<string, unknown> & { format: number; muted: boolean };

function isValidSettings(value: unknown): value is StoredSettings {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return record.format === SETTINGS_FORMAT && typeof record.muted === "boolean";
}

/** The stored settings object as written, or null when absent or unusable (an unusable value is removed). */
function readStoredSettings(): StoredSettings | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(SETTINGS_KEY);
  } catch {
    return null;
  }
  if (raw === null) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    removeKey(SETTINGS_KEY);
    return null;
  }
  if (!isValidSettings(parsed)) {
    removeKey(SETTINGS_KEY);
    return null;
  }
  return parsed;
}

function booleanOr(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

/**
 * The stored settings with defaults for every missing or invalid optional field
 * (palette "arcade", music/effects/vibration true, reducedEffects null); an
 * unusable object (no format 1, no boolean muted) is removed and all defaults apply.
 */
export function loadSettings(): Settings {
  const stored = readStoredSettings();
  return {
    muted: stored?.muted ?? false,
    palette: isPaletteId(stored?.palette) ? stored.palette : DEFAULT_PALETTE,
    music: booleanOr(stored?.music, true),
    effects: booleanOr(stored?.effects, true),
    reducedEffects: typeof stored?.reducedEffects === "boolean" ? stored.reducedEffects : null,
    vibration: booleanOr(stored?.vibration, true),
  };
}

/**
 * Merges `patch` into the stored object and writes `{ format: 1, ...stored, ...patch }`:
 * only fields that were stored or patched, never defaults (`muted` is written as
 * false if nothing was stored). `reducedEffects: null` removes the field.
 * Storage failures are ignored.
 */
export function saveSettings(patch: Partial<Settings>): void {
  const stored = readStoredSettings();
  const settings: Record<string, unknown> = {
    format: SETTINGS_FORMAT,
    muted: false,
    ...stored,
    ...patch,
  };
  settings.format = SETTINGS_FORMAT;
  if (settings.reducedEffects === null) delete settings.reducedEffects;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage full or unavailable: the setting is not kept.
  }
}

/** Stored mute setting; false when absent or unusable (an unusable value is removed). */
export function loadMuted(): boolean {
  return loadSettings().muted;
}

/** Stores `muted`, keeping the other stored fields; storage failures are ignored. */
export function saveMuted(muted: boolean): void {
  saveSettings({ muted });
}

/** Stored palette; "arcade" when absent or unknown (an unknown palette leaves the key in place). */
export function loadPalette(): PaletteId {
  return loadSettings().palette;
}

/** Stores the palette with the stored mute setting (false if none); storage failures are ignored. */
export function savePalette(id: PaletteId): void {
  saveSettings({ palette: id });
}

export const SAVE_KEY = "neon-pounce:save";
const SAVE_FORMAT = 1;
const SIZE = 6;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isUint32(value: unknown): boolean {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 0xffffffff;
}

/** An integer 0..5: a position, ring index or colour. */
function isIndex(value: unknown): boolean {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) < SIZE;
}

function isCount(value: unknown): boolean {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isIntegerIn(value: unknown, min: number, max: number): boolean {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

function isSlot(value: unknown): boolean {
  if (value === null) return true;
  if (!isRecord(value)) return false;
  if (value.kind === "joker") return true;
  return value.kind === "segment" && isIndex(value.colour);
}

function isPiece(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (value.kind === "joker" || value.kind === "cleaner") return true;
  return value.kind === "segment" && isIndex(value.position) && isIndex(value.colour);
}

function isRings(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length === SIZE &&
    value.every((ring) => Array.isArray(ring) && ring.length === SIZE && ring.every(isSlot))
  );
}

function isBag(value: unknown): boolean {
  return Array.isArray(value) && value.every(isIndex);
}

/** Shape check of a saved GameState (ARCHITECTURE "Save format"); no checks of game logic. */
function isValidSave(value: unknown): value is GameState {
  if (!isRecord(value)) return false;
  return (
    value.format === SAVE_FORMAT &&
    isUint32(value.seed) &&
    Array.isArray(value.rng) &&
    value.rng.length === 4 &&
    value.rng.every(isUint32) &&
    isRings(value.rings) &&
    isPiece(value.current) &&
    (value.timerMs === null ||
      (typeof value.timerMs === "number" && Number.isFinite(value.timerMs))) &&
    isCount(value.spawnAgeMs) &&
    isCount(value.mistaps) &&
    isCount(value.lives) &&
    isCount(value.discards) &&
    isCount(value.placements) &&
    isIntegerIn(value.level, 1, TUNING.levels.length) &&
    isCount(value.score) &&
    isIntegerIn(value.combo, 0, TUNING.comboMax) &&
    isCount(value.longestCombo) &&
    isCount(value.singleColourRings) &&
    isBag(value.positionBag) &&
    isBag(value.colourBag) &&
    typeof value.lastWasBonus === "boolean" &&
    (value.status === "playing" || value.status === "paused")
  );
}

/** The saved running game, or null; an unusable value is removed. Storage that throws counts as absent. */
export function loadSave(): GameState | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
  if (raw === null) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    removeKey(SAVE_KEY);
    return null;
  }
  if (!isValidSave(parsed)) {
    removeKey(SAVE_KEY);
    return null;
  }
  return parsed;
}

/** Writes the state as JSON; storage failures are ignored. */
export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or unavailable: the game is not kept.
  }
}

/** Removes the save; storage failures are ignored. */
export function clearSave(): void {
  removeKey(SAVE_KEY);
}
