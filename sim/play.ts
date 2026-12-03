// Plays bots against the headless core with the bot's own RNG.
import {
  createRng,
  type Input,
  newGame,
  type RingIndex,
  step,
  TUNING,
  type Tuning,
} from "../src/core/index.ts";
import { beginnerBot } from "./bots.ts";
import {
  type Bot,
  type CheckResult,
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

  const apply = (input: Input): void => {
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
  };

  while (state.status !== "over" && state.placements < MAX_PLACEMENTS) {
    // The bot acts once its thinking time and the input grace have passed.
    apply({ type: "tick", ms: Math.max(bot.thinkMs(state, rng), tuning.graceMs) });
    let action = bot.decide(state, rng);
    if (action.type === "tap" && rng.next() < bot.errorRate) {
      const other = (action.ring + 1 + rng.int(RING_COUNT - 1)) % RING_COUNT;
      action = { type: "tap", ring: other as RingIndex };
    }
    apply(action);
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

/** Phase 01: the beginner bot on all seeds. */
export function runSuite(tuning: Tuning = TUNING): SuiteResult {
  const bot = beginnerBot();
  return {
    configs: [
      { name: bot.name, dial: null, games: SEEDS.map((seed) => playGame(bot, seed, tuning)) },
    ],
    tuning,
  };
}

/** The balance checks SIM-02 to SIM-06 follow in a later phase. */
export function evaluateChecks(_s: SuiteResult): CheckResult[] {
  return [];
}
