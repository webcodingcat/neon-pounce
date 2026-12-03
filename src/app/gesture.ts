// Tells a tap from a swipe by the distance between pointer down and up.
import { TUNING, type Tuning } from "../core/index.ts";
import type { Point } from "./layout.ts";

export function classifyGesture(down: Point, up: Point, tuning: Tuning = TUNING): "tap" | "swipe" {
  return Math.hypot(up.x - down.x, up.y - down.y) >= tuning.swipeMinPx ? "swipe" : "tap";
}
