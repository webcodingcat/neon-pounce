// Reads and writes the best score, the settings and the running game in localStorage
// (ARCHITECTURE "Save format"). Every read validates the stored value and removes what it
// cannot use.

import { type GameState, TUNING } from "../core/index.ts";
import type { PaletteId } from "./render/palettes.ts";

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
const DEFAULT_PALETTE: PaletteId = "arcade";
// The ids of render/palettes.ts; storage checks them itself so that it stays free of the renderer.
const PALETTE_IDS: readonly string[] = ["arcade", "candy", "signal"];

type Settings = { format: number; muted: boolean; palette?: unknown };

function isValidSettings(value: unknown): value is Settings {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return record.format === SETTINGS_FORMAT && typeof record.muted === "boolean";
}

function isStoredPalette(value: unknown): value is PaletteId {
  return typeof value === "string" && PALETTE_IDS.includes(value);
}

/** The stored settings, or null when absent or unusable (an unusable value is removed). */
function loadSettings(): Settings | null {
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

function writeSettings(muted: boolean, palette: PaletteId | undefined): void {
  const settings =
    palette === undefined
      ? { format: SETTINGS_FORMAT, muted }
      : { format: SETTINGS_FORMAT, muted, palette };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage full or unavailable: the setting is not kept.
  }
}

/** Stored mute setting; false when absent or unusable (an unusable value is removed). */
export function loadMuted(): boolean {
  return loadSettings()?.muted ?? false;
}

/** Stores `muted`, keeping a stored valid palette; storage failures are ignored. */
export function saveMuted(muted: boolean): void {
  const palette = loadSettings()?.palette;
  writeSettings(muted, isStoredPalette(palette) ? palette : undefined);
}

/** Stored palette; "arcade" when absent or unknown (an unknown palette leaves the key in place). */
export function loadPalette(): PaletteId {
  const palette = loadSettings()?.palette;
  return isStoredPalette(palette) ? palette : DEFAULT_PALETTE;
}

/** Stores the palette with the stored mute setting (false if none); storage failures are ignored. */
export function savePalette(id: PaletteId): void {
  writeSettings(loadSettings()?.muted ?? false, id);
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
