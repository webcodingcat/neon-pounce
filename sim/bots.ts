// Bots of SPEC.md "Simulation". The parameters are assumptions, not
// calibrated against real players.
import {
  type GameState,
  isSingleColour,
  type RingIndex,
  type Rng,
  type Slot,
} from "../src/core/index.ts";
import type { Bot, BotAction } from "./types.ts";

const BEGINNER_FULLEST_CHANCE = 0.55;
const BEGINNER_ERROR_RATE = 0.08;
const BEGINNER_THINK_BASE_MS = 900;
const BEGINNER_THINK_MEAN_MS = 1200;
const SKILLED_ERROR_RATE = 0.02;
const SKILLED_THINK_BASE_MS = 600;
const SKILLED_THINK_MEAN_MS = 500;
/** Stock above which dial 0 would still discard for sorting: never reached. */
const SORT_DISCARD_STOCK = 5;
const SLOTS_PER_RING = 6;

function filledCount(slots: Slot[] | undefined): number {
  return (slots ?? []).filter((s) => s !== null).length;
}

/** Thinking time: base plus an exponential with the given mean. */
function thinkTime(rng: Rng, baseMs: number, meanMs: number): number {
  return baseMs - meanMs * Math.log(1 - rng.next());
}

/** Rings that can take the current piece, in index order. */
function candidateRings(state: GameState): RingIndex[] {
  const piece = state.current;
  const result: RingIndex[] = [];
  state.rings.forEach((slots, ring) => {
    const fits =
      piece.kind === "segment"
        ? slots[piece.position] === null
        : piece.kind === "cleaner" || slots.some((s) => s === null);
    if (fits) result.push(ring as RingIndex);
  });
  return result;
}

/** The fullest of the given rings; ties go to the lowest index. */
function fullest(state: GameState, rings: RingIndex[]): RingIndex | undefined {
  let best: RingIndex | undefined;
  for (const ring of rings) {
    if (best === undefined || filledCount(state.rings[ring]) > filledCount(state.rings[best])) {
      best = ring;
    }
  }
  return best;
}

/** No ring: a blockade; the core discards if possible, else gives up. */
function tapOrSwipe(ring: RingIndex | undefined): BotAction {
  return ring === undefined ? { type: "swipe" } : { type: "tap", ring };
}

export function beginnerBot(): Bot {
  return {
    name: "beginner",
    errorRate: BEGINNER_ERROR_RATE,
    decide(state: GameState, rng: Rng): BotAction {
      const rings = candidateRings(state);
      const piece = state.current;
      let ring: RingIndex | undefined;
      if (piece.kind === "cleaner") ring = fullest(state, rings);
      else if (piece.kind === "segment" && rng.next() < BEGINNER_FULLEST_CHANCE) {
        ring = fullest(state, rings);
      } else ring = rings[rng.int(rings.length)];
      return tapOrSwipe(ring);
    },
    thinkMs: (_state, rng) => thinkTime(rng, BEGINNER_THINK_BASE_MS, BEGINNER_THINK_MEAN_MS),
  };
}

/** `dial` 0..1 is the inclination to sort colours (1) rather than fill rings (0). */
export function skilledBot(dial: number): Bot {
  const discardAbove = Math.round(SORT_DISCARD_STOCK * (1 - dial));
  return {
    name: "skilled",
    errorRate: SKILLED_ERROR_RATE,
    decide(state: GameState): BotAction {
      const piece = state.current;
      const rings = candidateRings(state);
      if (piece.kind === "joker") return tapOrSwipe(fullest(state, rings));
      if (piece.kind === "cleaner") {
        const mixed = rings.filter((ring) => !isSingleColour(state.rings[ring] ?? []));
        return tapOrSwipe(fullest(state, mixed.length > 0 ? mixed : rings));
      }
      let best: { ring: RingIndex; sort: number; value: number } | undefined;
      for (const ring of rings) {
        const slots = state.rings[ring] ?? [];
        const others = slots.filter(
          (s) => s?.kind === "segment" && s.colour !== piece.colour,
        ).length;
        const sort = others === 0 ? 1 : -1 - others / SLOTS_PER_RING;
        const fill = filledCount(slots) / SLOTS_PER_RING;
        const value = dial * sort + (1 - dial) * fill;
        if (best === undefined || value > best.value) best = { ring, sort, value };
      }
      if (best === undefined) return { type: "swipe" };
      if (best.sort < 0 && state.discards > discardAbove) return { type: "swipe" };
      return { type: "tap", ring: best.ring };
    },
    thinkMs: (_state, rng) => thinkTime(rng, SKILLED_THINK_BASE_MS, SKILLED_THINK_MEAN_MS),
  };
}
