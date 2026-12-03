// The game as a pure state machine. `step` never mutates its argument and
// takes all chance from `state.rng`.
import { drawPiece } from "./draw.ts";
import { createRng } from "./rng.ts";
import { TUNING, type Tuning } from "./tuning.ts";
import { endTurn, levelInfo, type StepResult, swipe, tick, timeout } from "./turn.ts";
import type { GameEvent, GameState, Input, RingIndex, Slot } from "./types.ts";

const RING_COUNT = 6;
const SLOT_COUNT = 6;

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

// All non-joker segments of a full ring share one colour.
function oneColour(ring: Slot[]): boolean {
  const colours = new Set(ring.flatMap((s) => (s?.kind === "segment" ? [s.colour] : [])));
  return colours.size <= 1;
}

function tap(state: GameState, ring: RingIndex, tuning: Tuning): StepResult {
  const piece = state.current;
  const target = state.rings[ring];
  if (piece.kind !== "segment" || !target) return { state, events: [] };

  if (target[piece.position] !== null) {
    // The first piece has no timer, so its mis-taps cost nothing.
    const penalties = tuning.mistapPenaltiesMs;
    const penaltyMs =
      state.timerMs === null ? 0 : (penalties[Math.min(state.mistaps, penalties.length - 1)] ?? 0);
    const timerMs = state.timerMs === null ? null : state.timerMs - penaltyMs;
    const next = { ...state, mistaps: state.mistaps + 1, timerMs };
    const events: GameEvent[] = [{ type: "mistap", ring, penaltyMs }];
    if (timerMs !== null && timerMs <= 0) return timeout(next, events, tuning);
    return { state: next, events };
  }

  const rings = state.rings.map((slots) => [...slots]);
  const filled = rings[ring] as Slot[];
  filled[piece.position] = { kind: "segment", colour: piece.colour };
  const events: GameEvent[] = [{ type: "placed", ring, position: piece.position, points: 0 }];
  if (filled.every((slot) => slot !== null)) {
    rings[ring] = filled.map(() => null);
    events.push({
      type: "ringCleared",
      ring,
      singleColour: oneColour(filled),
      byCleaner: false,
      combo: 0,
      points: 0,
    });
  }
  return endTurn({ ...state, rings, placements: state.placements + 1 }, events, false, tuning);
}

export function step(state: GameState, input: Input, tuning: Tuning = TUNING): StepResult {
  if (state.status !== "playing") return { state, events: [] };
  switch (input.type) {
    case "tick":
      return tick(state, input.ms, tuning);
    case "tap":
    case "swipe":
      // Input grace: taps and swipes right after a spawn are ignored.
      if (state.spawnAgeMs < tuning.graceMs) return { state, events: [] };
      return input.type === "tap" ? tap(state, input.ring, tuning) : swipe(state, tuning);
    default:
      // Pause and resume follow in phase 05.
      return { state, events: [] };
  }
}
