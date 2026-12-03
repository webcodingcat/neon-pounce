// Pure board geometry between screen pixels and the rules core.
import { type Position, type RingIndex, TUNING, type Tuning } from "../core/index.ts";

export interface Point {
  x: number;
  y: number;
}

export interface Layout {
  cx: number;
  cy: number;
  /** Board side S in CSS px. */
  size: number;
  centreRadius: number;
  ringRadius: number;
  ringDistance: number;
}

export const HUD_HEIGHT_PX = 48;
export const BOARD_MARGIN_PX = 96;

const CENTRE_FRACTION = 0.16;
const RING_DISTANCE_FRACTION = 0.335;
const RING_RADIUS_FRACTION = 0.155;
const SECTOR = Math.PI / 3;

/** Layout of the board in the area below the HUD (CSS px), centred in it. */
export function computeLayout(width: number, height: number): Layout {
  const size = Math.max(0, Math.min(width, height - BOARD_MARGIN_PX));
  return {
    cx: width / 2,
    cy: height / 2,
    size,
    centreRadius: CENTRE_FRACTION * size,
    ringRadius: RING_RADIUS_FRACTION * size,
    ringDistance: RING_DISTANCE_FRACTION * size,
  };
}

/** Angle of a ring in radians, 0 = 12 o'clock, clockwise; ring 0 at 2 o'clock. */
function ringAngle(ring: RingIndex): number {
  return (ring + 1) * SECTOR;
}

/** Point at an angle (0 = 12 o'clock, clockwise) and a distance from (x, y). */
function polar(x: number, y: number, angle: number, distance: number): Point {
  return { x: x + distance * Math.sin(angle), y: y - distance * Math.cos(angle) };
}

export function ringCentre(l: Layout, ring: RingIndex): Point {
  return polar(l.cx, l.cy, ringAngle(ring), l.ringDistance);
}

/** Slot angle in radians, 0 = 12 o'clock, clockwise; position 0 at 1 o'clock. */
export function slotAngle(position: Position): number {
  return (position * 2 + 1) * (Math.PI / 6);
}

/**
 * The ring whose circle, widened by `tapTolerancePx`, holds the point; the nearer ring
 * centre wins where two hold it. Null elsewhere and inside the centre disc.
 */
export function ringAt(l: Layout, x: number, y: number, tuning: Tuning = TUNING): RingIndex | null {
  if (Math.hypot(x - l.cx, y - l.cy) < l.centreRadius) return null;
  let best: RingIndex | null = null;
  let bestDistance = l.ringRadius + tuning.tapTolerancePx;
  for (let ring = 0; ring < 6; ring++) {
    const c = ringCentre(l, ring as RingIndex);
    const d = Math.hypot(x - c.x, y - c.y);
    if (d <= bestDistance) {
      best = ring as RingIndex;
      bestDistance = d;
    }
  }
  return best;
}
