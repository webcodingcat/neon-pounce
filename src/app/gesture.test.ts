import { describe, expect, it } from "vitest";
import { TUNING } from "../core/index.ts";
import { classifyGesture } from "./gesture.ts";

const down = { x: 200, y: 300 };
const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

interface Case {
  name: string;
  up: { x: number; y: number };
  durationMs: number;
  sameRing: boolean;
  expected: "tap" | "swipe";
}

// Duration at which the average speed over the real distance is at least swipeMinSpeed.
const fastEnough = (distance: number) => Math.floor(distance / TUNING.swipeMinSpeed);
// Duration at which the average speed is just below swipeMinSpeed.
const tooSlow = (distance: number) => Math.ceil(distance / TUNING.swipeMinSpeed) + 1;

const cases: Case[] = [];
directions.forEach((direction, i) => {
  const angle = (i * Math.PI) / 4; // 0 = up, clockwise in 45° steps
  const at = (length: number) => {
    const up = { x: down.x + length * Math.sin(angle), y: down.y - length * Math.cos(angle) };
    return { up, distance: Math.hypot(up.x - down.x, up.y - down.y) };
  };
  for (const length of [0, TUNING.swipeMinPx - 1]) {
    const { up } = at(length);
    cases.push({
      name: `${direction}, ${length} px, fast: tap`,
      up,
      durationMs: 10,
      sameRing: false,
      expected: "tap",
    });
  }
  for (const length of [TUNING.swipeMinPx, 200]) {
    const { up, distance } = at(length);
    cases.push({
      name: `${direction}, ${length} px, same ring: tap`,
      up,
      durationMs: fastEnough(distance),
      sameRing: true,
      expected: "tap",
    });
    cases.push({
      name: `${direction}, ${length} px, just too slow: tap`,
      up,
      durationMs: tooSlow(distance),
      sameRing: false,
      expected: "tap",
    });
    cases.push({
      name: `${direction}, ${length} px, at min speed: swipe`,
      up,
      durationMs: fastEnough(distance),
      sameRing: false,
      expected: "swipe",
    });
    cases.push({
      name: `${direction}, ${length} px, fast: swipe`,
      up,
      durationMs: 10,
      sameRing: false,
      expected: "swipe",
    });
  }
});

describe("Gesture", () => {
  describe("MOVE_12", () => {
    it.each(cases)("$name", ({ up, durationMs, sameRing, expected }) => {
      expect(classifyGesture({ down, up, durationMs, sameRing })).toBe(expected);
    });
  });
});
