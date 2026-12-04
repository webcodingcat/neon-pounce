// Every number of the game in one place (SPEC.md "Game rules in numbers").
// Rules code reads these values and never contains a literal game number.

export interface LevelRow {
  /** First placement count at which this level applies. */
  fromPlacement: number;
  timerMs: number;
  colours: number;
  multiplier: number;
}

export interface Tuning {
  lives: number;
  discardsStart: number;
  discardsMax: number;
  /** Penalty per mis-tap on one piece; the last value repeats. */
  mistapPenaltiesMs: number[];
  /** Input grace after a spawn. */
  graceMs: number;
  /** Index 0 = level 1. */
  levels: LevelRow[];
  placementPoints: number;
  clearPoints: number;
  singleColourFactor: number;
  comboMax: number;
  /** Copies of each position in the position bag. */
  positionCopies: number;
  /** Draw weight = 1 + positionFreeWeight x free rings at that position. */
  positionFreeWeight: number;
  /** Placements of the forgiving start. */
  forgivingPlacements: number;
  /** Copies of each colour in the colour bag. */
  colourCopies: number;
  /** Placement from which bonus pieces can appear. */
  bonusFromPlacement: number;
  jokerChance: number;
  cleanerChance: number;
  /** Minimum movement in CSS px for a swipe. */
  swipeMinPx: number;
  /** Minimum average speed of a swipe in CSS px per ms. */
  swipeMinSpeed: number;
  /** Margin in CSS px around a ring's circle that still counts as a tap on it. */
  tapTolerancePx: number;
}

export const TUNING: Tuning = {
  lives: 3,
  discardsStart: 3,
  discardsMax: 5,
  mistapPenaltiesMs: [500, 1000, 2000, 4000],
  graceMs: 100,
  levels: [
    { fromPlacement: 0, timerMs: 5500, colours: 2, multiplier: 1.0 },
    { fromPlacement: 12, timerMs: 5000, colours: 2, multiplier: 1.25 },
    { fromPlacement: 25, timerMs: 4600, colours: 3, multiplier: 1.5 },
    { fromPlacement: 40, timerMs: 4200, colours: 3, multiplier: 1.75 },
    { fromPlacement: 55, timerMs: 3900, colours: 4, multiplier: 2.0 },
    { fromPlacement: 75, timerMs: 3600, colours: 4, multiplier: 2.25 },
    { fromPlacement: 95, timerMs: 3300, colours: 5, multiplier: 2.5 },
    { fromPlacement: 120, timerMs: 3000, colours: 5, multiplier: 2.75 },
    { fromPlacement: 145, timerMs: 2700, colours: 6, multiplier: 3.0 },
    { fromPlacement: 175, timerMs: 2400, colours: 6, multiplier: 3.25 },
    { fromPlacement: 205, timerMs: 2200, colours: 6, multiplier: 3.5 },
    { fromPlacement: 240, timerMs: 2000, colours: 6, multiplier: 3.75 },
  ],
  placementPoints: 10,
  clearPoints: 100,
  singleColourFactor: 3,
  comboMax: 6,
  positionCopies: 2,
  positionFreeWeight: 0.5,
  forgivingPlacements: 30,
  colourCopies: 2,
  bonusFromPlacement: 20,
  jokerChance: 0.03,
  cleanerChance: 0.02,
  swipeMinPx: 30,
  swipeMinSpeed: 0.3,
  tapTolerancePx: 10,
};
