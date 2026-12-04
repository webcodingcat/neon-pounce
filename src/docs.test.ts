import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { howToPlayPages } from "./app/screens/howtoplay.ts";
import { TUNING, type Tuning } from "./core/index.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const README = readFileSync(resolve(ROOT, "README.md"), "utf8");

// The body of the level-2 section with the given title, up to the next heading of level 1 or 2.
function section(markdown: string, title: string): string {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim().toLowerCase() === `## ${title.toLowerCase()}`);
  if (start < 0) return "";
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => /^#{1,2}\s/.test(l));
  return (end < 0 ? rest : rest.slice(0, end)).join("\n");
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Every number in the tuning file; times also in seconds, chances also in percent.
function tuningNumbers(value: unknown, key = ""): number[] {
  if (typeof value === "number") {
    const forms = [value];
    if (/ms$/i.test(key)) forms.push(value / 1000);
    if (/chance$/i.test(key)) forms.push(value * 100);
    return forms;
  }
  if (Array.isArray(value)) return value.flatMap((v) => tuningNumbers(v, key));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => tuningNumbers(v, k));
  }
  return [];
}

// All numbers written in a text.
function numbersIn(text: string): number[] {
  return (text.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
}

function countOf(numbers: number[], value: number): number {
  return numbers.filter((n) => Math.abs(n - value) < 1e-9).length;
}

function howToPlayNumbers(tuning: Tuning): number[] {
  const lines = howToPlayPages(tuning).flatMap((page) => page.lines);
  return numbersIn(lines.join("\n"));
}

describe("Docs", () => {
  it("DOC_01", () => {
    const pkg = JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf8")) as {
      scripts?: Record<string, string>;
    };
    const scripts = Object.keys(pkg.scripts ?? {});
    expect(scripts.length).toBeGreaterThan(0);
    const development = section(README, "Development");
    expect(development, 'README.md has a "Development" section').not.toBe("");
    const missing = scripts.filter(
      (name) => !new RegExp(`(^|[^\\w:-])${escapeRegExp(name)}(?![\\w:-])`).test(development),
    );
    expect(missing).toEqual([]);
  });

  it("DOC_02", () => {
    const howToPlay = section(README, "How to play");
    expect(howToPlay, 'README.md has a "How to play" section').not.toBe("");
    const allowed = tuningNumbers(TUNING);
    const numbers = (howToPlay.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
    const unknown = numbers.filter((n) => !allowed.some((a) => Math.abs(a - n) < 1e-9));
    expect(unknown).toEqual([]);
  });

  it("DOC_03", () => {
    const targets = [...README.matchAll(/\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)].map(
      (m) => m[1] ?? "",
    );
    const relative = targets.filter((t) => t !== "" && !/^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(t));
    const broken = relative.filter((t) => {
      const path = decodeURIComponent(t.split(/[#?]/)[0] ?? "");
      return path !== "" && !existsSync(resolve(ROOT, path));
    });
    expect(broken).toEqual([]);
  });

  it("DOC_04", () => {
    const allowed = tuningNumbers(TUNING);
    const base = howToPlayNumbers(TUNING);
    const unknown = base.filter((n) => !allowed.some((a) => Math.abs(a - n) < 1e-9));
    expect(unknown).toEqual([]);

    const levels = TUNING.levels;
    const last = levels.length - 1;
    // Each change: a patched tuning and the old and new values as the text shows them.
    const changes: { name: string; tuning: Tuning; old: number[]; now: number[] }[] = [
      { name: "lives", tuning: { ...TUNING, lives: 7 }, old: [TUNING.lives], now: [7] },
      {
        name: "start discards",
        tuning: { ...TUNING, discardsStart: 4 },
        old: [TUNING.discardsStart],
        now: [4],
      },
      {
        name: "maximum discards",
        tuning: { ...TUNING, discardsMax: 9 },
        old: [TUNING.discardsMax],
        now: [9],
      },
      {
        name: "mis-tap penalties",
        tuning: { ...TUNING, mistapPenaltiesMs: [300, 700, 1100, 2900] },
        old: TUNING.mistapPenaltiesMs.map((ms) => ms / 1000),
        now: [0.3, 0.7, 1.1, 2.9],
      },
      {
        name: "first level timer",
        tuning: {
          ...TUNING,
          levels: levels.map((row, i) => (i === 0 ? { ...row, timerMs: 6700 } : row)),
        },
        old: [(levels[0]?.timerMs ?? 0) / 1000],
        now: [6.7],
      },
      {
        name: "last level timer",
        tuning: {
          ...TUNING,
          levels: levels.map((row, i) => (i === last ? { ...row, timerMs: 1300 } : row)),
        },
        old: [(levels[last]?.timerMs ?? 0) / 1000],
        now: [1.3],
      },
      {
        name: "combo maximum",
        tuning: { ...TUNING, comboMax: 8 },
        old: [TUNING.comboMax],
        now: [8],
      },
      {
        name: "bonus start placement",
        tuning: { ...TUNING, bonusFromPlacement: 33 },
        old: [TUNING.bonusFromPlacement],
        now: [33],
      },
    ];
    for (const { name, tuning, old, now } of changes) {
      const changed = howToPlayNumbers(tuning);
      for (const value of now) {
        expect(countOf(changed, value), `${name}: new value ${value} shown`).toBeGreaterThan(
          countOf(base, value),
        );
      }
      for (const value of old) {
        expect(countOf(changed, value), `${name}: old value ${value} gone`).toBeLessThan(
          countOf(base, value),
        );
      }
    }
  });
});
