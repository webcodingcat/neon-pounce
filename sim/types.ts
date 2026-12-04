// Shared types of the simulation (ARCHITECTURE.md "Simulation").
import type { GameState, RingIndex, Rng, Tuning } from "../src/core/index.ts";

export interface Bot {
  name: string;
  decide(state: GameState, rng: Rng): BotAction;
  thinkMs(state: GameState, rng: Rng): number;
  errorRate: number;
}

export type BotAction = { type: "tap"; ring: RingIndex } | { type: "swipe" };

export interface GameResult {
  seed: number;
  placements: number;
  level: number;
  score: number;
  /** Placement count at the first ring clear, or null. */
  firstClearAt: number | null;
  singleColourRings: number;
  longestCombo: number;
  movesWithEmptyStock: number;
  movesWithFullStock: number;
  /** Placements, discards, give-ups and timeouts. */
  moves: number;
  ringsCleared: number;
  /** The game stopped at MAX_PLACEMENTS. */
  hitLimit: boolean;
}

export interface SuiteResult {
  configs: { name: string; dial: number | null; games: GameResult[] }[];
  tuning: Tuning;
}

export interface CheckResult {
  id: string;
  passed: boolean;
  measured: string;
  limit: string;
}

export const SEEDS: number[] = Array.from({ length: 200 }, (_, i) => i + 1);

export const MAX_PLACEMENTS = 2000;

/** Sorting dials of the skilled bot in the suite. */
export const DIALS: number[] = [0, 0.25, 0.5, 0.75, 1];

/** The dial meant by "skilled bot" without a dial. */
export const DEFAULT_DIAL = 0.5;
