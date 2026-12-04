import { describe, expect, it } from "vitest";
import { howToPlayPages, POSITION_SENTENCE } from "./howtoplay.ts";

describe("HowToPlay", () => {
  it("UI_07", () => {
    const pages = howToPlayPages();
    expect(pages.map((page) => page.topic)).toEqual([
      "position",
      "place",
      "mistap",
      "discard",
      "clear",
      "joker",
      "cleaner",
      "levels",
    ]);
    expect(pages[0]?.lines[0]).toBe(POSITION_SENTENCE);
    for (const page of pages) {
      expect(page.lines.length).toBeGreaterThanOrEqual(1);
      expect(page.lines.length).toBeLessThanOrEqual(3);
    }
  });
});
