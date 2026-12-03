// Markdown report of a simulation run.
import { writeFileSync } from "node:fs";
import { TUNING, type Tuning } from "../src/core/index.ts";
import {
  evaluateChecks,
  firstClearMedian,
  LATE_FIRST_CLEAR,
  lateFirstClearShare,
} from "./checks.ts";
import { runSuite } from "./play.ts";
import type { CheckResult, GameResult, SuiteResult } from "./types.ts";

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] as number;
  return ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
}

/** Quartiles by linear interpolation between order statistics (q at index q × (n − 1)). */
export function quartiles(values: number[]): {
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
} {
  const sorted = [...values].sort((a, b) => a - b);
  const at = (q: number): number => {
    const pos = q * (sorted.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    const a = sorted[lo] as number;
    return a + ((sorted[hi] as number) - a) * (pos - lo);
  };
  return {
    min: sorted[0] as number,
    q1: at(0.25),
    median: median(sorted),
    q3: at(0.75),
    max: sorted[sorted.length - 1] as number,
  };
}

function sum(games: GameResult[], measure: (g: GameResult) => number): number {
  return games.reduce((total, g) => total + measure(g), 0);
}

function percent(part: number, whole: number): string {
  return `${((100 * part) / whole).toFixed(1)} %`;
}

/** A Markdown table with padded columns, as the formatter writes it. */
function table(header: string[], rows: string[][]): string[] {
  const widths = header.map((h, i) => Math.max(h.length, ...rows.map((r) => (r[i] ?? "").length)));
  const line = (cells: string[]) =>
    `| ${widths.map((w, i) => (cells[i] ?? "").padEnd(w)).join(" | ")} |`;
  return [line(header), line(widths.map((w) => "-".repeat(w))), ...rows.map(line)];
}

export function renderReport(s: SuiteResult, checks: CheckResult[]): string {
  const lines: string[] = ["# Simulation report", ""];
  for (const config of s.configs) {
    const games = config.games;
    const placements = games.map((g) => g.placements);
    const moves = sum(games, (g) => g.moves);
    const title = config.dial === null ? config.name : `${config.name} (dial ${config.dial})`;
    const rows: [string, string | number][] = [
      ["Games", games.length],
      ["Games at the limit", games.filter((g) => g.hitLimit).length],
      ["Score, median", median(games.map((g) => g.score))],
      ["Placements median", median(placements)],
      [
        "Moves with an empty stock",
        percent(
          sum(games, (g) => g.movesWithEmptyStock),
          moves,
        ),
      ],
      [
        "Moves with a full stock",
        percent(
          sum(games, (g) => g.movesWithFullStock),
          moves,
        ),
      ],
      ["Rings cleared per game, median", median(games.map((g) => g.ringsCleared))],
    ];
    if (config.dial === null) {
      const firstClear = firstClearMedian(games);
      rows.push(
        ["Placements min", Math.min(...placements)],
        ["Placements max", Math.max(...placements)],
        ["First clear, median placement", Number.isFinite(firstClear) ? firstClear : "never"],
        [
          `First clear later than ${LATE_FIRST_CLEAR} or never`,
          `${(100 * lateFirstClearShare(games)).toFixed(1)} %`,
        ],
      );
    } else {
      const spread = quartiles(placements);
      rows.push(
        ["Placements min", spread.min],
        ["Placements q1", spread.q1],
        ["Placements q3", spread.q3],
        ["Placements max", spread.max],
      );
    }
    lines.push(
      `## ${title}`,
      "",
      ...table(
        ["Measure", "Value"],
        rows.map(([name, value]) => [name, String(value)]),
      ),
      "",
    );
  }
  lines.push("## Checks", "");
  const checkRows = checks.map((c) => [c.id, c.passed ? "pass" : "FAIL", c.measured, c.limit]);
  lines.push(...table(["Check", "Result", "Measured", "Limit"], checkRows), "");
  const tuningRows = Object.entries(s.tuning)
    .filter(([key]) => key !== "levels")
    .map(([key, value]) => [key, JSON.stringify(value)]);
  const levelRows = s.tuning.levels.map((row, i) =>
    [i + 1, row.fromPlacement, row.timerMs, row.colours, row.multiplier].map(String),
  );
  lines.push(
    "## Tuning",
    "",
    ...table(["Name", "Value"], tuningRows),
    "",
    "### levels",
    "",
    ...table(["Level", "From placement", "Timer ms", "Colours", "Multiplier"], levelRows),
    "",
  );
  return lines.join("\n");
}

/** Runs the suite and the checks and writes the report to `path`. */
export function writeReport(
  path: string,
  tuning: Tuning = TUNING,
): { suite: SuiteResult; checks: CheckResult[] } {
  const suite = runSuite(tuning);
  const checks = evaluateChecks(suite);
  writeFileSync(path, renderReport(suite, checks));
  return { suite, checks };
}
