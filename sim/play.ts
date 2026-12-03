// Plays bots against the headless core with the bot's own RNG.
import {
  createRng,
  type GameEvent,
  type Input,
  newGame,
  type RingIndex,
  step,
  TUNING,
  type Tuning,
} from "../src/core/index.ts";
import { beginnerBot, skilledBot } from "./bots.ts";
import {
  type Bot,
  type CheckResult,
  DIALS,
  type GameResult,
  MAX_PLACEMENTS,
  SEEDS,
  type SuiteResult,
} from "./types.ts";

const BOT_SEED_SALT = 0x9e3779b9;
const RING_COUNT = 6;

export function playGame(bot: Bot, seed: number, tuning: Tuning = TUNING): GameResult {
  const rng = createRng((seed ^ BOT_SEED_SALT) >>> 0);
  let state = newGame(seed, tuning);
  let firstClearAt: number | null = null;
  let ringsCleared = 0;
  let moves = 0;
  let movesWithEmptyStock = 0;
  let movesWithFullStock = 0;

  const apply = (input: Input): GameEvent[] => {
    const stock = state.discards;
    const result = step(state, input, tuning);
    for (const event of result.events) {
      if (
        event.type === "placed" ||
        event.type === "discarded" ||
        event.type === "gaveUp" ||
        event.type === "timeout"
      ) {
        moves++;
        if (stock === 0) movesWithEmptyStock++;
        if (stock >= tuning.discardsMax) movesWithFullStock++;
      }
      if (event.type === "ringCleared") {
        ringsCleared++;
        if (firstClearAt === null && !event.byCleaner) firstClearAt = result.state.placements;
      }
    }
    state = result.state;
    return result.events;
  };

  while (state.status !== "over" && state.placements < MAX_PLACEMENTS) {
    // One piece: think, then act; after a mis-tap think again for half a new time.
    let thinkMs = bot.thinkMs(state, rng);
    for (;;) {
      // The bot cannot act before the input grace ends; a thinking time at or
      // above the remaining timer lets the piece time out.
      const waitMs = Math.max(thinkMs, tuning.graceMs - state.spawnAgeMs);
      const tickMs = state.timerMs === null ? waitMs : Math.min(waitMs, state.timerMs);
      if (apply({ type: "tick", ms: tickMs }).some((e) => e.type === "timeout")) break;
      let action = bot.decide(state, rng);
      if (action.type === "tap" && rng.next() < bot.errorRate) {
        const other = (action.ring + 1 + rng.int(RING_COUNT - 1)) % RING_COUNT;
        action = { type: "tap", ring: other as RingIndex };
      }
      const events = apply(action);
      if (!events.some((e) => e.type === "mistap") || events.some((e) => e.type === "timeout")) {
        break;
      }
      thinkMs = bot.thinkMs(state, rng) / 2;
    }
  }

  return {
    seed,
    placements: state.placements,
    level: state.level,
    score: state.score,
    firstClearAt,
    singleColourRings: state.singleColourRings,
    longestCombo: state.longestCombo,
    movesWithEmptyStock,
    movesWithFullStock,
    moves,
    ringsCleared,
    hitLimit: state.placements >= MAX_PLACEMENTS,
  };
}

/** The beginner bot, then the skilled bot at each dial, on all seeds. */
export function runSuite(tuning: Tuning = TUNING): SuiteResult {
  const bots: { bot: Bot; dial: number | null }[] = [
    { bot: beginnerBot(), dial: null },
    ...DIALS.map((dial) => ({ bot: skilledBot(dial), dial })),
  ];
  return {
    configs: bots.map(({ bot, dial }) => ({
      name: bot.name,
      dial,
      games: SEEDS.map((seed) => playGame(bot, seed, tuning)),
    })),
    tuning,
  };
}

/** The balance checks SIM-02 to SIM-06 follow in a later phase. */
export function evaluateChecks(_s: SuiteResult): CheckResult[] {
  return [];
}
