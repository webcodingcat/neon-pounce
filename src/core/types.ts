// Shared types of the rules core (ARCHITECTURE.md "Rules core").

/** Slot of a ring: 0 = 1 o'clock, clockwise in 2-hour steps (1, 3, 5, 7, 9, 11). */
export type Position = 0 | 1 | 2 | 3 | 4 | 5;
/** Ring around the centre: 0 = 2 o'clock, clockwise (2, 4, 6, 8, 10, 12). */
export type RingIndex = 0 | 1 | 2 | 3 | 4 | 5;
/** Index into the palette of UI-SPEC.md; level n uses colours 0..k-1. */
export type Colour = 0 | 1 | 2 | 3 | 4 | 5;

export type Piece =
  | { kind: "segment"; position: Position; colour: Colour }
  | { kind: "joker" }
  | { kind: "cleaner" };

export type Slot = null | { kind: "segment"; colour: Colour } | { kind: "joker" };

export type GameStatus = "playing" | "paused" | "over";

export interface GameState {
  /** Save format version. */
  format: 1;
  /** uint32 the game was started with. */
  seed: number;
  /** sfc32 state, advanced by draws only. */
  rng: [number, number, number, number];
  /** [ring][position], 6 x 6. */
  rings: Slot[][];
  current: Piece;
  /** Remaining time of `current`; null = no timer (first segment). */
  timerMs: number | null;
  /** Time since `current` appeared (input grace). */
  spawnAgeMs: number;
  /** Mis-taps on `current`. */
  mistaps: number;
  lives: number;
  discards: number;
  /** Placements so far (taps that landed a piece, cleaner included). */
  placements: number;
  /** 1..12 */
  level: number;
  score: number;
  /** Current combo, 0..6. */
  combo: number;
  longestCombo: number;
  singleColourRings: number;
  /** Remaining entries of the position bag. */
  positionBag: Position[];
  /** Remaining entries of the colour bag. */
  colourBag: Colour[];
  lastWasBonus: boolean;
  status: GameStatus;
}

export type Input =
  | { type: "tap"; ring: RingIndex }
  | { type: "swipe" }
  /** Elapsed time while playing; ignored when paused or over. */
  | { type: "tick"; ms: number }
  | { type: "pause" }
  | { type: "resume" };

export type GameEvent =
  | { type: "spawned"; piece: Piece }
  /** Segment or joker; position = slot filled. */
  | { type: "placed"; ring: RingIndex; position: Position; points: number }
  /** Cleaner used; no "placed" event. */
  | { type: "cleaned"; ring: RingIndex }
  | { type: "mistap"; ring: RingIndex; penaltyMs: number }
  | { type: "discarded" }
  /** Swipe with empty stock. */
  | { type: "gaveUp" }
  | { type: "timeout" }
  | {
      type: "ringCleared";
      ring: RingIndex;
      singleColour: boolean;
      byCleaner: boolean;
      combo: number;
      points: number;
    }
  | { type: "discardReturned" }
  | { type: "lifeLost"; livesLeft: number }
  | { type: "levelUp"; level: number }
  | { type: "paused" }
  | { type: "resumed" }
  | { type: "gameOver" };
