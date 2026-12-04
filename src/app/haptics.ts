// Vibration feedback for game events (SPEC.md "Settings and effects", AV-14).
import type { GameEvent } from "../core/index.ts";

/** SPEC.md "Settings and effects"; values in ms as passed to navigator.vibrate. */
export const VIBRATION = {
  mistap: [40],
  cleared: [25],
  singleColour: [25, 50, 25],
  lifeLost: [150],
} as const satisfies Record<string, readonly number[]>;

export interface Haptics {
  /** typeof navigator.vibrate === "function" at creation. */
  readonly supported: boolean;
  setEnabled(on: boolean): void;
  /**
   * At most one navigator.vibrate call per step: lifeLost before a single-colour
   * ringCleared before a ringCleared before a mistap. Never throws.
   */
  play(events: readonly GameEvent[]): void;
}

// A higher rank wins when one step holds several vibrating events.
function rankOf(event: GameEvent): number {
  switch (event.type) {
    case "lifeLost":
      return 4;
    case "ringCleared":
      return event.singleColour ? 3 : 2;
    case "mistap":
      return 1;
    default:
      return 0;
  }
}

const PATTERN_BY_RANK: readonly (readonly number[] | null)[] = [
  null,
  VIBRATION.mistap,
  VIBRATION.cleared,
  VIBRATION.singleColour,
  VIBRATION.lifeLost,
];

export function createHaptics(enabled: boolean): Haptics {
  const supported = typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
  let on = enabled;
  return {
    supported,
    setEnabled(value: boolean): void {
      on = value;
    },
    play(events: readonly GameEvent[]): void {
      if (!on || !supported) return;
      let rank = 0;
      for (const event of events) rank = Math.max(rank, rankOf(event));
      const pattern = PATTERN_BY_RANK[rank];
      if (!pattern) return;
      try {
        navigator.vibrate(pattern.map((ms) => Math.max(0, Math.round(ms))));
      } catch {
        // A refused or failing vibration is not worth interrupting the game.
      }
    },
  };
}
