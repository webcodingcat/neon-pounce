// Markdown report of a simulation run.
import { writeFileSync } from "node:fs";
import { TUNING, type Tuning } from "../src/core/index.ts";
import { evaluateChecks, runSuite } from "./play.ts";
import type { CheckResult, SuiteResult } from "./types.ts";

/** First clears later than this placement are counted (SIM-04). */
const LATE_FIRST_CLEAR = 20;

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length === 0) return Number.NaN;
  if (sorted.length % 2 === 1) return sorted[mid] as number;
  return ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
}

function percent(part: number, whole: number): string {
  return whole === 0 ? "-" : `${((100 * part) / whole).toFixed(1)} %`;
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
    const firstClears = games.flatMap((g) => (g.firstClearAt === null ? [] : [g.firstClearAt]));
    const lateOrNever = games.filter(
      (g) => g.firstClearAt === null || g.firstClearAt > LATE_FIRST_CLEAR,
    ).length;
    const title = config.dial === null ? config.name : `${config.name} (dial ${config.dial})`;
    const rows: [string, string | number][] = [
      ["Games", games.length],
      ["Games at the limit", games.filter((g) => g.hitLimit).length],
      ["Placements min", Math.min(...placements)],
      ["Placements median", median(placements)],
      ["Placements max", Math.max(...placements)],
      ["Rings cleared per game, median", median(games.map((g) => g.ringsCleared))],
      ["First clear, median placement", firstClears.length > 0 ? median(firstClears) : "never"],
      [`First clear later than ${LATE_FIRST_CLEAR} or never`, percent(lateOrNever, games.length)],
    ];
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
  if (checks.length === 0) lines.push("No checks yet.", "");
  else {
    const rows = checks.map((c) => [c.id, c.passed ? "pass" : "FAIL", c.measured, c.limit]);
    lines.push(...table(["Check", "Result", "Measured", "Limit"], rows), "");
  }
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
