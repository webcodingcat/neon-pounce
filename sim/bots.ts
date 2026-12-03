// Bots of SPEC.md "Simulation". The parameters are assumptions, not
// calibrated against real players.
import type { GameState, RingIndex, Rng, Slot } from "../src/core/index.ts";
import type { Bot, BotAction } from "./types.ts";

const BEGINNER_FULLEST_CHANCE = 0.55;
const BEGINNER_ERROR_RATE = 0.08;

function filledCount(slots: Slot[] | undefined): number {
  return (slots ?? []).filter((s) => s !== null).length;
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
      // A blockade: discard if possible, else give up; the core decides which.
      return ring === undefined ? { type: "swipe" } : { type: "tap", ring };
    },
    // Thinking times follow in phase 03; until then the bot acts as soon as the input grace ends.
    thinkMs: () => 0,
  };
}
