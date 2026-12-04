import { describe, expect, it } from "vitest";
import { type RingIndex, TUNING } from "../core/index.ts";
import { computeLayout, ringAt, ringCentre } from "./layout.ts";

const layout = computeLayout(400, 600);
// A small board on which the tap margins of neighbouring rings overlap (gap 7 % < 2 × margin).
const small = computeLayout(200, 300);
const tolerance = TUNING.tapTolerancePx;
const rings: RingIndex[] = [0, 1, 2, 3, 4, 5];

// Point at `distance` from `from` in the direction of `to`.
function towards(
  from: { x: number; y: number },
  to: { x: number; y: number },
  distance: number,
): { x: number; y: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  return { x: from.x + (dx / len) * distance, y: from.y + (dy / len) * distance };
}

// Point at `distance` from the ring centre, on the side facing away from the board centre.
function outward(ring: RingIndex, distance: number): { x: number; y: number } {
  const c = ringCentre(layout, ring);
  const board = { x: layout.cx, y: layout.cy };
  return towards(c, { x: 2 * c.x - board.x, y: 2 * c.y - board.y }, distance);
}

// Angle in degrees from 12 o'clock, clockwise.
function pointAt(angleDeg: number, distance: number): { x: number; y: number } {
  const a = (angleDeg * Math.PI) / 180;
  return { x: layout.cx + distance * Math.sin(a), y: layout.cy - distance * Math.cos(a) };
}

interface Case {
  name: string;
  point: { x: number; y: number };
  expected: RingIndex | null;
}

const cases: Case[] = [];
const smallCases: Case[] = [];
for (const ring of rings) {
  const next = ((ring + 1) % 6) as RingIndex;
  const a = ringCentre(layout, ring);
  cases.push(
    { name: `ring ${ring}, centre`, point: a, expected: ring },
    {
      name: `ring ${ring}, just inside its edge`,
      point: outward(ring, layout.ringRadius - 1),
      expected: ring,
    },
    {
      name: `ring ${ring}, within the margin outside its edge`,
      point: outward(ring, layout.ringRadius + tolerance - 1),
      expected: ring,
    },
    {
      name: `ring ${ring}, beyond the margin`,
      point: outward(ring, layout.ringRadius + tolerance + 2),
      expected: null,
    },
  );
  const sa = ringCentre(small, ring);
  const sb = ringCentre(small, next);
  const half = Math.hypot(sb.x - sa.x, sb.y - sa.y) / 2;
  smallCases.push(
    {
      name: `gap between ring ${ring} and ring ${next}, nearer ring ${ring}`,
      point: towards(sa, sb, half - 1),
      expected: ring,
    },
    {
      name: `gap between ring ${ring} and ring ${next}, nearer ring ${next}`,
      point: towards(sa, sb, half + 1),
      expected: next,
    },
  );
}
cases.push({ name: "centre point", point: { x: layout.cx, y: layout.cy }, expected: null });
for (const angle of [0, 45, 150, 270]) {
  cases.push({
    name: `inside the centre disc at ${angle}°`,
    point: pointAt(angle, layout.centreRadius * 0.9),
    expected: null,
  });
}
// On each ring's own angle, just inside the centre disc but within that ring's margin.
for (const ring of rings) {
  const c = ringCentre(layout, ring);
  const point = towards({ x: layout.cx, y: layout.cy }, c, layout.centreRadius - 1);
  cases.push({ name: `inside the centre disc towards ring ${ring}`, point, expected: null });
}

describe("Layout", () => {
  describe("MOVE_10", () => {
    it.each(cases)("$name", ({ point, expected }) => {
      expect(ringAt(layout, point.x, point.y)).toBe(expected);
    });
    it.each(smallCases)("$name", ({ point, expected }) => {
      expect(ringAt(small, point.x, point.y)).toBe(expected);
    });
  });
});
