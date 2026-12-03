import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { TUNING } from "../src/core/index.ts";
import { runSuite } from "./play.ts";
import { writeReport } from "./report.ts";
import { MAX_PLACEMENTS, SEEDS } from "./types.ts";

const ALL_SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);
// A blockade needs the piece's slot taken in all six rings.
const MIN_PLACEMENTS_FOR_BLOCKADE = 6;

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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
});
