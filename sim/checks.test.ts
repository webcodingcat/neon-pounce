import { beforeAll, describe, expect, it } from "vitest";
import { TUNING } from "../src/core/index.ts";
import { evaluateChecks } from "./checks.ts";
import { runSuite } from "./play.ts";
import { median } from "./report.ts";
import {
  type CheckResult,
  DEFAULT_DIAL,
  DIALS,
  type GameResult,
  SEEDS,
  type SuiteResult,
} from "./types.ts";

// REQUIREMENTS.md "Simulation".
const SKILLED_PLACEMENTS_MIN = 150;
const SKILLED_PLACEMENTS_MAX = 300;
const BEGINNER_MEDIAN_LEVEL_MIN = 7;
const FIRST_CLEAR_MEDIAN_MAX = 15;
const LATE_AFTER = 20;
const LATE_SHARE_MIN = 0.05;
const LATE_SHARE_MAX = 0.25;
const MIDDLE_DIALS = [0.25, 0.5, 0.75];
const WIN_SHARE_MIN = 0.9;

type GameOverrides = (index: number) => Partial<GameResult>;

function game(seed: number, overrides: Partial<GameResult>): GameResult {
  return {
    seed,
    placements: 200,
    level: 5,
    score: 1000,
    firstClearAt: 10,
    singleColourRings: 0,
    longestCombo: 1,
    movesWithEmptyStock: 0,
    movesWithFullStock: 0,
    moves: 200,
    ringsCleared: 10,
    hitLimit: false,
    ...overrides,
  };
}

/**
 * A synthetic suite over the 200 seeds that passes every check unless the
 * overrides change it: beginner first, then skilled at each dial.
 */
function makeSuite(opts: {
  beginner?: GameOverrides;
  skilled?: (dial: number) => GameOverrides;
}): SuiteResult {
  const beginnerDefault: GameOverrides = (i) => ({
    level: 5,
    score: 100,
    firstClearAt: i < 20 ? LATE_AFTER + 1 : 10,
  });
  const skilledDefault =
    (dial: number): GameOverrides =>
    () => ({
      placements: 200,
      score: dial === DEFAULT_DIAL ? 2000 : 1500,
    });
  const beginner = opts.beginner ?? beginnerDefault;
  const skilled = opts.skilled ?? skilledDefault;
  return {
    configs: [
      { name: "beginner", dial: null, games: SEEDS.map((s, i) => game(s, beginner(i))) },
      ...DIALS.map((dial) => ({
        name: "skilled",
        dial,
        games: SEEDS.map((s, i) => game(s, skilled(dial)(i))),
      })),
    ],
    tuning: TUNING,
  };
}

function check(checks: CheckResult[], id: string): CheckResult {
  const found = checks.find((c) => c.id === id);
  if (!found) throw new Error(`no check ${id}`);
  return found;
}

function gamesOf(s: SuiteResult, name: string, dial: number | null): GameResult[] {
  const config = s.configs.find((c) => c.name === name && c.dial === dial);
  if (!config) throw new Error(`no configuration ${name} ${dial}`);
  return config.games;
}

/** Sets the first `count` games to `value` and the rest to `rest`. */
function split<T>(count: number, value: T, rest: T): (i: number) => T {
  return (i) => (i < count ? value : rest);
}

describe("Checks", () => {
  let real: SuiteResult;
  let realChecks: CheckResult[];

  beforeAll(() => {
    real = runSuite();
    realChecks = evaluateChecks(real);
  }, 120_000);

  it("SIM_02", () => {
    const placements = gamesOf(real, "skilled", DEFAULT_DIAL).map((g) => g.placements);
    const m = median(placements);
    expect(m).toBeGreaterThanOrEqual(SKILLED_PLACEMENTS_MIN);
    expect(m).toBeLessThanOrEqual(SKILLED_PLACEMENTS_MAX);
    expect(check(realChecks, "SIM-02").passed).toBe(true);
  });

  it("SIM_02_Limits", () => {
    const cases = [
      { median: 149, passed: false },
      { median: 150, passed: true },
      { median: 300, passed: true },
      { median: 301, passed: false },
    ];
    for (const c of cases) {
      const s = makeSuite({
        skilled: (dial) => () => ({
          placements: c.median,
          score: dial === DEFAULT_DIAL ? 2000 : 1500,
        }),
      });
      expect(check(evaluateChecks(s), "SIM-02").passed, `median ${c.median}`).toBe(c.passed);
    }
  });

  it("SIM_03", () => {
    const levels = gamesOf(real, "beginner", null).map((g) => g.level);
    expect(median(levels)).toBeGreaterThanOrEqual(BEGINNER_MEDIAN_LEVEL_MIN);
    expect(check(realChecks, "SIM-03").passed).toBe(true);
  });

  it("SIM_03_Limits", () => {
    const cases = [
      { name: "median 6", level: split(200, 6, 6), passed: false },
      { name: "median 6.5", level: split(100, 6, 7), passed: false },
      { name: "median 7", level: split(200, 7, 7), passed: true },
    ];
    for (const c of cases) {
      const s = makeSuite({
        beginner: (i) => ({ level: c.level(i), score: 100, firstClearAt: i < 20 ? 21 : 10 }),
      });
      expect(check(evaluateChecks(s), "SIM-03").passed, c.name).toBe(c.passed);
    }
  });

  it("SIM_04", () => {
    const firstClears = gamesOf(real, "beginner", null).map((g) => g.firstClearAt);
    const m = median(firstClears.map((f) => f ?? Number.POSITIVE_INFINITY));
    expect(m).toBeLessThanOrEqual(FIRST_CLEAR_MEDIAN_MAX);
    const late = firstClears.filter((f) => f === null || f > LATE_AFTER).length;
    const share = late / firstClears.length;
    expect(share).toBeGreaterThanOrEqual(LATE_SHARE_MIN);
    expect(share).toBeLessThanOrEqual(LATE_SHARE_MAX);
    expect(check(realChecks, "SIM-04").passed).toBe(true);
  });

  it("SIM_04_Limits", () => {
    // 200 games: 9 = 4.5 %, 10 = 5 %, 50 = 25 %, 51 = 25.5 %.
    const cases: { name: string; firstClear: (i: number) => number | null; passed: boolean }[] = [
      { name: "median 15", firstClear: split(20, 21, 15), passed: true },
      { name: "median 16", firstClear: split(20, 21, 16), passed: false },
      { name: "late share 4.5 %", firstClear: split(9, 21, 10), passed: false },
      { name: "late share 5 %", firstClear: split(10, 21, 10), passed: true },
      { name: "late share 25 %", firstClear: split(50, 21, 10), passed: true },
      { name: "late share 25.5 %", firstClear: split(51, 21, 10), passed: false },
      // 5 % only when the games that never clear count as late.
      {
        name: "never counted as late",
        firstClear: split<number | null>(10, null, 10),
        passed: true,
      },
      // 99 at 10, 51 at 16, 50 never: with "never" as the latest the median is 16;
      // without those games it would be 10.
      {
        name: "never pulls the median up",
        firstClear: (i) => (i < 50 ? null : i < 101 ? 16 : 10),
        passed: false,
      },
    ];
    for (const c of cases) {
      const s = makeSuite({
        beginner: (i) => ({ level: 5, score: 100, firstClearAt: c.firstClear(i) }),
      });
      expect(check(evaluateChecks(s), "SIM-04").passed, c.name).toBe(c.passed);
    }
  });

  it("SIM_05", () => {
    const medians = DIALS.map((dial) => ({
      dial,
      score: median(gamesOf(real, "skilled", dial).map((g) => g.score)),
    }));
    const best = Math.max(...medians.map((m) => m.score));
    const bestDials = medians.filter((m) => m.score === best).map((m) => m.dial);
    expect(
      bestDials.some((d) => MIDDLE_DIALS.includes(d)),
      `medians ${JSON.stringify(medians)}`,
    ).toBe(true);
    expect(check(realChecks, "SIM-05").passed).toBe(true);
  });

  it("SIM_05_Limits", () => {
    const cases: { name: string; scores: Record<string, number>; passed: boolean }[] = [
      { name: "best at 0", scores: { "0": 3000 }, passed: false },
      { name: "best at 1", scores: { "1": 3000 }, passed: false },
      { name: "best at 0.5", scores: { "0.5": 3000 }, passed: true },
      { name: "end tied with the best middle", scores: { "0": 3000, "0.75": 3000 }, passed: true },
    ];
    for (const c of cases) {
      const s = makeSuite({
        skilled: (dial) => () => ({ placements: 200, score: c.scores[String(dial)] ?? 1500 }),
      });
      expect(check(evaluateChecks(s), "SIM-05").passed, c.name).toBe(c.passed);
    }
  });

  it("SIM_06", () => {
    const beginner = gamesOf(real, "beginner", null);
    const skilled = gamesOf(real, "skilled", DEFAULT_DIAL);
    const wins = skilled.filter((g) => {
      const other = beginner.find((b) => b.seed === g.seed);
      return other !== undefined && g.score > other.score;
    }).length;
    expect(wins / SEEDS.length).toBeGreaterThanOrEqual(WIN_SHARE_MIN);
    expect(check(realChecks, "SIM-06").passed).toBe(true);
  });

  it("SIM_06_Limits", () => {
    // Beginner scores 1000 on every seed; the skilled bot at the default dial
    // wins with 2000, loses with 500 and ties with 1000.
    const cases: { name: string; score: (i: number) => number; passed: boolean }[] = [
      { name: "179 wins of 200", score: split(179, 2000, 500), passed: false },
      { name: "180 wins of 200", score: split(180, 2000, 500), passed: true },
      {
        name: "179 wins and 21 ties",
        score: (i) => (i < 179 ? 2000 : 1000),
        passed: false,
      },
    ];
    for (const c of cases) {
      const s = makeSuite({
        beginner: (i) => ({ level: 5, score: 1000, firstClearAt: i < 20 ? 21 : 10 }),
        skilled: (dial) => (i) => ({
          placements: 200,
          score: dial === DEFAULT_DIAL ? c.score(i) : 1500,
        }),
      });
      expect(check(evaluateChecks(s), "SIM-06").passed, c.name).toBe(c.passed);
    }
  });
});
