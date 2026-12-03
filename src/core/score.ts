// Score, combo and level rules (SPEC.md "Game rules in numbers").
import type { Tuning } from "./tuning.ts";
import type { Slot } from "./types.ts";

/** All non-joker segments share one colour; a ring of jokers only counts too. */
export function isSingleColour(ring: Slot[]): boolean {
  const colours = new Set(ring.flatMap((s) => (s?.kind === "segment" ? [s.colour] : [])));
  return colours.size <= 1;
}

/** Points of one placement at the multiplier of the level before any level-up. */
export function placementPoints(multiplier: number, tuning: Tuning): number {
  return Math.round(tuning.placementPoints * multiplier);
}

/** Points of one cleared ring; `combo` includes this clear. */
export function clearPoints(
  multiplier: number,
  singleColour: boolean,
  combo: number,
  tuning: Tuning,
): number {
  const factor = singleColour ? tuning.singleColourFactor : 1;
  return Math.round(tuning.clearPoints * multiplier * factor * combo);
}

/** Combo after a placement: up by one on a clear (capped), else back to 0. */
export function nextCombo(combo: number, cleared: boolean, tuning: Tuning): number {
  return cleared ? Math.min(combo + 1, tuning.comboMax) : 0;
}

/** Level for a placement count: the last row whose `fromPlacement` is reached. */
export function levelFor(placements: number, tuning: Tuning): number {
  let level = 1;
  tuning.levels.forEach((row, i) => {
    if (placements >= row.fromPlacement) level = i + 1;
  });
  return level;
}
