// Tells a tap from a swipe by distance, average speed and whether the pointer stayed in its ring.
import { TUNING, type Tuning } from "../core/index.ts";
import type { Point } from "./layout.ts";

export interface Gesture {
  down: Point;
  up: Point;
  /** Time from pointer down to pointer up. */
  durationMs: number;
  /** True when the pointer went down on a ring and came up on the same ring. */
  sameRing: boolean;
}

export function classifyGesture(g: Gesture, tuning: Tuning = TUNING): "tap" | "swipe" {
  const distance = Math.hypot(g.up.x - g.down.x, g.up.y - g.down.y);
  if (distance < tuning.swipeMinPx || g.sameRing) return "tap";
  return distance / Math.max(g.durationMs, 1) >= tuning.swipeMinSpeed ? "swipe" : "tap";
}
