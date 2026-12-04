// The balance checks SIM-02 to SIM-06 (REQUIREMENTS.md "Simulation").
import { median } from "./report.ts";
import {
  type CheckResult,
  DEFAULT_DIAL,
  DIALS,
  type GameResult,
  type SuiteResult,
} from "./types.ts";

const SKILLED_PLACEMENTS_MIN = 150;
const SKILLED_PLACEMENTS_MAX = 300;
const BEGINNER_MEDIAN_LEVEL_MIN = 4;
const FIRST_CLEAR_MEDIAN_MAX = 15;
/** First clears later than this placement, or none, are late (SIM-04). */
export const LATE_FIRST_CLEAR = 20;
const LATE_SHARE_MIN = 0.05;
const LATE_SHARE_MAX = 0.25;
const MIDDLE_DIALS = [0.25, 0.5, 0.75];
const WIN_SHARE_MIN = 0.9;

/** Median first clear with "never" counted as later than any placement (Infinity). */
export function firstClearMedian(games: GameResult[]): number {
  return median(games.map((g) => g.firstClearAt ?? Number.POSITIVE_INFINITY));
}

/** Share of games whose first clear is later than LATE_FIRST_CLEAR or never. */
export function lateFirstClearShare(games: GameResult[]): number {
  const late = games.filter((g) => g.firstClearAt === null || g.firstClearAt > LATE_FIRST_CLEAR);
  return late.length / games.length;
}

function gamesOf(s: SuiteResult, name: string, dial: number | null): GameResult[] {
  const config = s.configs.find((c) => c.name === name && c.dial === dial);
  if (!config) throw new Error(`suite has no configuration ${name} at dial ${dial}`);
  return config.games;
}

function pct(share: number): string {
  return `${(share * 100).toFixed(1)} %`;
}

export function evaluateChecks(s: SuiteResult): CheckResult[] {
  const beginner = gamesOf(s, "beginner", null);
  const skilled = gamesOf(s, "skilled", DEFAULT_DIAL);

  const placements = median(skilled.map((g) => g.placements));
  const level = median(beginner.map((g) => g.level));
  const firstClear = firstClearMedian(beginner);
  const lateShare = lateFirstClearShare(beginner);

  const scores = DIALS.map((dial) => median(gamesOf(s, "skilled", dial).map((g) => g.score)));
  const best = Math.max(...scores);
  const bestDials = DIALS.filter((_, i) => scores[i] === best);

  const beginnerScores = new Map(beginner.map((g) => [g.seed, g.score]));
  const wins = skilled.filter((g) => g.score > (beginnerScores.get(g.seed) ?? Infinity)).length;
  const winShare = wins / skilled.length;

  return [
    {
      id: "SIM-02",
      passed: placements >= SKILLED_PLACEMENTS_MIN && placements <= SKILLED_PLACEMENTS_MAX,
      measured: `median placements ${placements} (skilled, dial ${DEFAULT_DIAL})`,
      limit: `${SKILLED_PLACEMENTS_MIN} to ${SKILLED_PLACEMENTS_MAX}`,
    },
    {
      id: "SIM-03",
      passed: level >= BEGINNER_MEDIAN_LEVEL_MIN,
      measured: `median level ${level} (beginner)`,
      limit: `at least ${BEGINNER_MEDIAN_LEVEL_MIN}`,
    },
    {
      id: "SIM-04",
      passed:
        firstClear <= FIRST_CLEAR_MEDIAN_MAX &&
        lateShare >= LATE_SHARE_MIN &&
        lateShare <= LATE_SHARE_MAX,
      measured:
        `median first clear ${Number.isFinite(firstClear) ? firstClear : "never"}, ` +
        `${pct(lateShare)} later than ${LATE_FIRST_CLEAR} or never (beginner)`,
      limit:
        `median at most ${FIRST_CLEAR_MEDIAN_MAX}, ` +
        `${pct(LATE_SHARE_MIN)} to ${pct(LATE_SHARE_MAX)} late`,
    },
    {
      id: "SIM-05",
      passed: bestDials.some((d) => MIDDLE_DIALS.includes(d)),
      measured: `best median score ${best} at dial ${bestDials.join(", ")}`,
      limit: `best at dial ${MIDDLE_DIALS.join(", ")}`,
    },
    {
      id: "SIM-06",
      passed: winShare >= WIN_SHARE_MIN,
      measured: `skilled (dial ${DEFAULT_DIAL}) wins ${wins} of ${skilled.length} seeds (${pct(winShare)})`,
      limit: `at least ${pct(WIN_SHARE_MIN)}`,
    },
  ];
}
