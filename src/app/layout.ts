// Pure board geometry between screen pixels and the rules core.
import type { Position, RingIndex } from "../core/index.ts";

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

/** The ring whose 60° sector holds the point, at any distance; null inside the centre disc. */
export function ringAt(l: Layout, x: number, y: number): RingIndex | null {
  const dx = x - l.cx;
  const dy = y - l.cy;
  if (Math.hypot(dx, dy) < l.centreRadius) return null;
  const angle = Math.atan2(dx, -dy); // 0 = 12 o'clock, clockwise, range (-PI, PI]
  const turns = (angle + 2 * Math.PI) % (2 * Math.PI);
  // Sector of ring r spans its angle +-30°; ring 0 is centred at 60°.
  const sector = Math.floor((turns + SECTOR / 2) / SECTOR) % 6; // 0 = 12 o'clock
  return ((sector + 5) % 6) as RingIndex;
}
