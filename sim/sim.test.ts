import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { TUNING } from "../src/core/index.ts";
import { runSuite } from "./play.ts";
import { quartiles, renderReport, writeReport } from "./report.ts";
import {
  type CheckResult,
  DIALS,
  type GameResult,
  MAX_PLACEMENTS,
  SEEDS,
  type SuiteResult,
} from "./types.ts";

const ALL_SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);
// A blockade needs the piece's slot taken in all six rings.
const MIN_PLACEMENTS_FOR_BLOCKADE = 6;

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Matches a number that is not part of a longer number. */
function numberPattern(value: number | string): RegExp {
  return new RegExp(`(^|[^\\d.])${escapeRegExp(String(value))}($|[^\\d.])`);
}

/** The text of the `## ` section whose heading names the skilled bot at `dial`. */
function skilledSection(report: string, dial: number): string {
  const sections = report.split(/^## /m).slice(1);
  const found = sections.filter((section) => {
    const heading = section.split("\n", 1)[0] ?? "";
    return /skilled/i.test(heading) && numberPattern(dial).test(heading);
  });
  expect(found, `one section for skilled at dial ${dial}`).toHaveLength(1);
  return found[0] ?? "";
}

/** A synthetic game; stock counts and placements differ per dial and per seed. */
function syntheticGame(seed: number, dialIndex: number): GameResult {
  return {
    seed,
    placements: 1000 * (dialIndex + 1) + 4 * seed,
    level: 5,
    score: 1000,
    firstClearAt: 10,
    singleColourRings: 0,
    longestCombo: 1,
    movesWithEmptyStock: 123 + 37 * dialIndex,
    movesWithFullStock: 41 + 53 * dialIndex,
    moves: 1000,
    ringsCleared: 10,
    hitLimit: false,
  };
}

describe("Simulation", () => {
  const tempDirs: string[] = [];
  afterAll(() => {
    for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
  });

  it("SIM_01_Suite", { timeout: 60_000 }, () => {
    expect(SEEDS).toEqual(ALL_SEEDS);
    const suite = runSuite();
    expect(suite.configs.length).toBeGreaterThan(0);
    for (const config of suite.configs) {
      expect(config.games.map((g) => g.seed)).toEqual(ALL_SEEDS);
      for (const game of config.games) {
        if (game.hitLimit) {
          expect(game.placements).toBe(MAX_PLACEMENTS);
        } else {
          expect(game.placements).toBeGreaterThanOrEqual(MIN_PLACEMENTS_FOR_BLOCKADE);
          expect(game.placements).toBeLessThan(MAX_PLACEMENTS);
        }
      }
    }
  });

  it("SIM_01_Report", { timeout: 60_000 }, () => {
    const dir = mkdtempSync(join(tmpdir(), "neon-pounce-sim-"));
    tempDirs.push(dir);
    const path = join(dir, "report.md");
    expect(existsSync(path)).toBe(false);

    const { suite } = writeReport(path);

    expect(existsSync(path)).toBe(true);
    const report = readFileSync(path, "utf8");
    expect(report).toMatch(/^#/m);

    const placements = (suite.configs[0]?.games ?? []).map((g) => g.placements);
    expect(placements.length).toBe(200);
    const min = Math.min(...placements);
    const max = Math.max(...placements);

    expect(report).toMatch(/games[^\n]*\b200\b/i);
    expect(report).toMatch(/placements/i);
    expect(report).toMatch(/\bmin/i);
    expect(report).toMatch(/\bmedian\b/i);
    expect(report).toMatch(/\bmax/i);
    expect(report).toMatch(new RegExp(`(^|\\D)${min}(\\D|$)`));
    expect(report).toMatch(new RegExp(`(^|\\D)${max}(\\D|$)`));
    expect(report).toMatch(/first clear/i);
    for (const key of Object.keys(TUNING)) {
      expect(report, `tuning value ${key}`).toMatch(new RegExp(escapeRegExp(key), "i"));
    }
  });

  it("SIM_07", () => {
    const suite: SuiteResult = {
      configs: [
        { name: "beginner", dial: null, games: SEEDS.map((seed) => syntheticGame(seed, 0)) },
        ...DIALS.map((dial, d) => ({
          name: "skilled",
          dial,
          games: SEEDS.map((seed) => syntheticGame(seed, d)),
        })),
      ],
      tuning: TUNING,
    };
    const checks: CheckResult[] = [
      { id: "SIM-02", passed: true, measured: "200", limit: "150 to 300" },
    ];

    const report = renderReport(suite, checks);

    for (const config of suite.configs) {
      if (config.dial === null) continue;
      const section = skilledSection(report, config.dial);
      const games = config.games;
      const moves = games.reduce((sum, g) => sum + g.moves, 0);
      const empty = games.reduce((sum, g) => sum + g.movesWithEmptyStock, 0) / moves;
      const full = games.reduce((sum, g) => sum + g.movesWithFullStock, 0) / moves;
      for (const [label, share] of [
        ["empty", empty],
        ["full", full],
      ] as const) {
        const text = (share * 100).toFixed(1);
        expect(section, `dial ${config.dial} ${label} stock share`).toMatch(
          new RegExp(`(^|[^\\d.])${escapeRegExp(text)}\\s?%`),
        );
      }
      const spread = quartiles(games.map((g) => g.placements));
      for (const key of ["min", "q1", "median", "q3", "max"] as const) {
        expect(section, `dial ${config.dial} placements ${key}`).toMatch(
          numberPattern(spread[key]),
        );
      }
    }
  });
});
