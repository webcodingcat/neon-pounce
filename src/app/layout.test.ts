import { describe, expect, it } from "vitest";
import type { RingIndex } from "../core/index.ts";
import { computeLayout, ringAt } from "./layout.ts";

const layout = computeLayout(400, 600);

// Angle in degrees from 12 o'clock, clockwise; ring 0 sits at 2 o'clock (60°).
function ringAngle(ring: RingIndex): number {
  return 60 + ring * 60;
}

function pointAt(angleDeg: number, distance: number): { x: number; y: number } {
  const a = (angleDeg * Math.PI) / 180;
  return { x: layout.cx + distance * Math.sin(a), y: layout.cy - distance * Math.cos(a) };
}

interface Case {
  name: string;
  angle: number;
  distance: number;
  expected: RingIndex | null;
}

const near = layout.centreRadius + 2;
const far = layout.size;
const cases: Case[] = [];
for (const ring of [0, 1, 2, 3, 4, 5] as RingIndex[]) {
  for (const [edge, offset] of [
    ["counter-clockwise edge", -28],
    ["middle", 0],
    ["clockwise edge", 28],
  ] as const) {
    for (const [reach, distance] of [
      ["near the centre", near],
      ["far from the centre", far],
    ] as const) {
      cases.push({
        name: `ring ${ring}, ${edge}, ${reach}`,
        angle: ringAngle(ring) + offset,
        distance,
        expected: ring,
      });
    }
  }
}
cases.push({ name: "centre point", angle: 0, distance: 0, expected: null });
for (const angle of [0, 45, 150, 270]) {
  cases.push({
    name: `inside the centre disc at ${angle}°`,
    angle,
    distance: layout.centreRadius * 0.9,
    expected: null,
  });
}

describe("Layout", () => {
  describe("MOVE_10", () => {
    it.each(cases)("$name", ({ angle, distance, expected }) => {
      const { x, y } = pointAt(angle, distance);
      expect(ringAt(layout, x, y)).toBe(expected);
    });
  });
});
