// The game as a pure state machine. `step` never mutates its argument and
// takes all chance from `state.rng`.
import { drawPiece } from "./draw.ts";
import { createRng, rngFromState } from "./rng.ts";
import { TUNING, type Tuning } from "./tuning.ts";
import type { GameEvent, GameState, GameStatus, Input, Piece, RingIndex, Slot } from "./types.ts";

const RING_COUNT = 6;
const SLOT_COUNT = 6;

export function levelInfo(
  level: number,
  tuning: Tuning = TUNING,
): { timerMs: number; colours: number; multiplier: number } {
  const row = tuning.levels[Math.min(Math.max(level, 1), tuning.levels.length) - 1];
  if (!row) throw new Error(`tuning has no level ${level}`);
  return { timerMs: row.timerMs, colours: row.colours, multiplier: row.multiplier };
}

function emptyRings(): Slot[][] {
  return Array.from({ length: RING_COUNT }, () => Array.from({ length: SLOT_COUNT }, () => null));
}

export function newGame(seed: number, tuning: Tuning = TUNING): GameState {
  const rng = createRng(seed);
  const current = drawPiece(rng, levelInfo(1, tuning).colours);
  return {
    format: 1,
    seed: seed >>> 0,
    rng: rng.state(),
    rings: emptyRings(),
    current,
    timerMs: null,
    spawnAgeMs: 0,
    mistaps: 0,
    lives: tuning.lives,
    discards: tuning.discardsStart,
    placements: 0,
    level: 1,
    score: 0,
    combo: 0,
    longestCombo: 0,
    singleColourRings: 0,
    positionBag: [],
    colourBag: [],
    lastWasBonus: false,
    status: "playing",
  };
}

function fitsAnyRing(rings: Slot[][], piece: Piece): boolean {
  if (piece.kind !== "segment") return true;
  return rings.some((ring) => ring[piece.position] === null);
}

export function step(
  state: GameState,
  input: Input,
  tuning: Tuning = TUNING,
): { state: GameState; events: GameEvent[] } {
  // Phase 01 handles taps only; swipe, tick, pause and resume follow in phase 02.
  if (input.type !== "tap" || state.status !== "playing") return { state, events: [] };
  const piece = state.current;
  if (piece.kind !== "segment") return { state, events: [] };

  const ring: RingIndex = input.ring;
  const target = state.rings[ring];
  if (!target) return { state, events: [] };
  if (target[piece.position] !== null) {
    return {
      state: { ...state, mistaps: state.mistaps + 1 },
      events: [{ type: "mistap", ring, penaltyMs: 0 }],
    };
  }

  const events: GameEvent[] = [];
  const rings = state.rings.map((slots) => [...slots]);
  const filled = rings[ring] as Slot[];
  filled[piece.position] = { kind: "segment", colour: piece.colour };
  events.push({ type: "placed", ring, position: piece.position, points: 0 });

  if (filled.every((slot) => slot !== null)) {
    rings[ring] = filled.map(() => null);
    events.push({
      type: "ringCleared",
      ring,
      singleColour: false,
      byCleaner: false,
      combo: 0,
      points: 0,
    });
  }

  const rng = rngFromState(state.rng);
  const next = drawPiece(rng, levelInfo(state.level, tuning).colours);
  events.push({ type: "spawned", piece: next });

  let status: GameStatus = state.status;
  // Temporary end of phase 01: the game is over when the new piece fits no ring.
  // Phase 02 replaces it with lives, discards and the timer.
  if (!fitsAnyRing(rings, next)) {
    status = "over";
    events.push({ type: "gameOver" });
  }

  return {
    state: {
      ...state,
      rng: rng.state(),
      rings,
      current: next,
      spawnAgeMs: 0,
      mistaps: 0,
      placements: state.placements + 1,
      status,
    },
    events,
  };
}
