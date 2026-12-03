import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { TUNING } from "./core/index.ts";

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
});
