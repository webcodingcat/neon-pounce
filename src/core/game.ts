// The game as a pure state machine. `step` never mutates its argument and
// takes all chance from `state.rng`.
import { drawPiece } from "./draw.ts";
import { createRng } from "./rng.ts";
import { clearPoints, isSingleColour, nextCombo, placementPoints } from "./score.ts";
import { TUNING, type Tuning } from "./tuning.ts";
import { endTurn, levelInfo, type StepResult, swipe, tick, timeout } from "./turn.ts";
import type { GameEvent, GameState, Input, RingIndex, Slot } from "./types.ts";

const RING_COUNT = 6;
const SLOT_COUNT = 6;

function emptyRings(): Slot[][] {
  return Array.from({ length: RING_COUNT }, () => Array.from({ length: SLOT_COUNT }, () => null));
}

export function newGame(seed: number, tuning: Tuning = TUNING): GameState {
  const rings = emptyRings();
  const drawn = drawPiece(
    {
      rng: createRng(seed).state(),
      rings,
      placements: 0,
      positionBag: [],
      colourBag: [],
      lastWasBonus: false,
    },
    levelInfo(1, tuning).colours,
    false,
    tuning,
  );
  return {
    format: 1,
    seed: seed >>> 0,
    rng: drawn.rng,
    rings,
    current: drawn.piece,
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
    positionBag: drawn.positionBag,
    colourBag: drawn.colourBag,
    lastWasBonus: drawn.lastWasBonus,
    status: "playing",
  };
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
  // Points use the multiplier of the level before any level-up of this placement.
  const { multiplier } = levelInfo(state.level, tuning);
  const points = placementPoints(multiplier, tuning);
  const events: GameEvent[] = [{ type: "placed", ring, position: piece.position, points }];
  const cleared = filled.every((slot) => slot !== null);
  const combo = nextCombo(state.combo, cleared, tuning);
  let { score, discards, singleColourRings } = state;
  score += points;
  if (cleared) {
    rings[ring] = filled.map(() => null);
    const singleColour = isSingleColour(filled);
    const ringPoints = clearPoints(multiplier, singleColour, combo, tuning);
    score += ringPoints;
    events.push({
      type: "ringCleared",
      ring,
      singleColour,
      byCleaner: false,
      combo,
      points: ringPoints,
    });
    if (singleColour) {
      singleColourRings += 1;
      if (discards < tuning.discardsMax) {
        discards += 1;
        events.push({ type: "discardReturned" });
      }
    }
  }
  const next: GameState = {
    ...state,
    rings,
    placements: state.placements + 1,
    score,
    combo,
    longestCombo: Math.max(state.longestCombo, combo),
    discards,
    singleColourRings,
  };
  return endTurn(next, events, false, tuning);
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
