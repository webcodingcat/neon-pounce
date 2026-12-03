import { describe, expect, it } from "vitest";
import { TUNING } from "../core/index.ts";
import { classifyGesture } from "./gesture.ts";

const down = { x: 200, y: 300 };
const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const lengths = [0, TUNING.swipeMinPx - 1, TUNING.swipeMinPx, 200];

interface Case {
  name: string;
  up: { x: number; y: number };
  expected: "tap" | "swipe";
}

const cases: Case[] = [];
directions.forEach((direction, i) => {
  const angle = (i * Math.PI) / 4; // 0 = up, clockwise in 45° steps
  for (const length of lengths) {
    cases.push({
      name: `${direction}, ${length} px`,
      up: { x: down.x + length * Math.sin(angle), y: down.y - length * Math.cos(angle) },
      expected: length < TUNING.swipeMinPx ? "tap" : "swipe",
    });
  }
});

describe("Gesture", () => {
  describe("MOVE_12", () => {
    it.each(cases)("$name", ({ up, expected }) => {
      expect(classifyGesture(down, up)).toBe(expected);
    });
  });
});
