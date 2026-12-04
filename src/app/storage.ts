// Reads and writes the best score in localStorage (ARCHITECTURE "Save format").
// Every read validates the stored value and removes what it cannot use.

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

function isValidSettings(value: unknown): value is { format: number; muted: boolean } {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return record.format === SETTINGS_FORMAT && typeof record.muted === "boolean";
}

/** Stored mute setting; false when absent or unusable (an unusable value is removed). */
export function loadMuted(): boolean {
  let raw: string | null;
  try {
    raw = localStorage.getItem(SETTINGS_KEY);
  } catch {
    return false;
  }
  if (raw === null) return false;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    removeKey(SETTINGS_KEY);
    return false;
  }
  if (!isValidSettings(parsed)) {
    removeKey(SETTINGS_KEY);
    return false;
  }
  return parsed.muted;
}

/** Stores `{ format: 1, muted }`; storage failures are ignored. */
export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ format: SETTINGS_FORMAT, muted }));
  } catch {
    // Storage full or unavailable: the setting is not kept.
  }
}
