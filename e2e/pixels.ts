// Canvas pixel reads of the e2e tests (EXPERIMENTS.md E11): the colour of the
// centre segment on `#board-canvas` and whether a small canvas holds a picture.
// Read only after a frame and at least 300 ms of fake time after an input.
import { expect, type Locator, type Page } from "@playwright/test";
import { type Layout, slotAngle } from "../src/app/layout.ts";
import type { Position } from "../src/core/index.ts";

export type Rgb = [number, number, number];

/** The app's background `#0b0618`; the board adds it to every segment colour. */
const BACKGROUND: Rgb = [0x0b, 0x06, 0x18];
/** Allowed deviation per channel. */
const TOLERANCE = 8;

/**
 * One 1×1 pixel of `#board-canvas` inside the centre segment at `position`:
 * 0.55 × 0.9 × `centreRadius` from the centre along `slotAngle(position)`, at
 * CSS coordinates × min(devicePixelRatio, 2).
 */
export async function centreSegmentRgb(
  page: Page,
  layout: Layout,
  position: Position,
): Promise<Rgb> {
  const angle = slotAngle(position);
  const distance = 0.55 * 0.9 * layout.centreRadius;
  const css = {
    x: layout.cx + distance * Math.sin(angle),
    y: layout.cy - distance * Math.cos(angle),
  };
  return page.locator("#board-canvas").evaluate((node, p) => {
    const canvas = node as HTMLCanvasElement;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("board canvas has no 2d context");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const d = ctx.getImageData(Math.floor(p.x * dpr), Math.floor(p.y * dpr), 1, 1).data;
    return [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0] as [number, number, number];
  }, css);
}

/** The colour a segment of `hex` ("#rrggbb") shows on the board: min(255, hex + background). */
export function expectedRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  const channels: Rgb = [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
  return channels.map((c, i) => Math.min(255, c + (BACKGROUND[i] ?? 0))) as Rgb;
}

/** Fails unless every channel of `actual` lies within ±8 of `expected`. */
export function expectRgbClose(actual: Rgb, expected: Rgb, message?: string): void {
  const off = actual.map((c, i) => Math.abs(c - (expected[i] ?? 0)));
  expect(Math.max(...off), `${message ?? "colour"}: ${actual} vs ${expected}`).toBeLessThanOrEqual(
    TOLERANCE,
  );
}

/** Share of the canvas's pixels that are lit: alpha > 200 and a channel more than 40 from the background. */
export async function litShare(canvas: Locator): Promise<number> {
  return canvas.evaluate((node, bg) => {
    const c = node as HTMLCanvasElement;
    const ctx = c.getContext("2d");
    if (!ctx || c.width === 0 || c.height === 0) return 0;
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let lit = 0;
    for (let i = 0; i < d.length; i += 4) {
      if ((d[i + 3] ?? 0) <= 200) continue;
      if (
        Math.abs((d[i] ?? 0) - bg[0]) > 40 ||
        Math.abs((d[i + 1] ?? 0) - bg[1]) > 40 ||
        Math.abs((d[i + 2] ?? 0) - bg[2]) > 40
      ) {
        lit++;
      }
    }
    return lit / (c.width * c.height);
  }, BACKGROUND);
}

// E16 helpers: glow beside the centre wedge and differences against a settled board.

/** E16: a sample this far beside the centre wedge's bisector lies in the glow, not in the wedge. */
const SIDE_ANGLE = (32 * Math.PI) / 180;

/** Largest channel distance of `rgb` from the background. */
function deviation(rgb: Rgb): number {
  return Math.max(...rgb.map((c, i) => Math.abs(c - (BACKGROUND[i] ?? 0))));
}

/**
 * Colours of `#board-canvas` at CSS points (1×1 each, at CSS × min(devicePixelRatio, 2)).
 */
export async function boardRgbAt(
  page: Page,
  points: readonly { x: number; y: number }[],
): Promise<Rgb[]> {
  return page.locator("#board-canvas").evaluate((node, ps) => {
    const canvas = node as HTMLCanvasElement;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("board canvas has no 2d context");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    return ps.map((p) => {
      const d = ctx.getImageData(Math.floor(p.x * dpr), Math.floor(p.y * dpr), 1, 1).data;
      return [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0] as [number, number, number];
    });
  }, points);
}

/**
 * E16 glow sample: the larger background deviation of the two 1×1 samples at
 * 0.55 × 0.9 × `centreRadius` from the centre and ±32° from the bisector of the
 * centre wedge at `position`. Glow reads ≥ 30, none ≤ 8.
 */
export async function centreSideDeviation(
  page: Page,
  layout: Layout,
  position: Position,
): Promise<number> {
  const distance = 0.55 * 0.9 * layout.centreRadius;
  const points = [-SIDE_ANGLE, SIDE_ANGLE].map((side) => {
    const angle = slotAngle(position) + side;
    return {
      x: layout.cx + distance * Math.sin(angle),
      y: layout.cy - distance * Math.cos(angle),
    };
  });
  const rgbs = await boardRgbAt(page, points);
  return Math.max(...rgbs.map(deviation));
}

/** Whether every channel of `a` lies within ±8 of `b`. */
export function rgbClose(a: Rgb, b: Rgb): boolean {
  return a.every((c, i) => Math.abs(c - (b[i] ?? 0)) <= TOLERANCE);
}

/** RGBA pixels of a CSS rectangle of `#board-canvas`, clipped to the canvas, in device pixels. */
export interface Snapshot {
  data: number[];
}

/** Reads the CSS rectangle `rect` of `#board-canvas` (× min(devicePixelRatio, 2)). */
export async function boardSnapshot(
  page: Page,
  rect: { x: number; y: number; width: number; height: number },
): Promise<Snapshot> {
  return page.locator("#board-canvas").evaluate((node, r) => {
    const canvas = node as HTMLCanvasElement;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("board canvas has no 2d context");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const x = Math.max(0, Math.floor(r.x * dpr));
    const y = Math.max(0, Math.floor(r.y * dpr));
    const w = Math.min(canvas.width - x, Math.max(1, Math.round(r.width * dpr)));
    const h = Math.min(canvas.height - y, Math.max(1, Math.round(r.height * dpr)));
    if (w <= 0 || h <= 0) throw new Error("rectangle outside the board canvas");
    return { data: Array.from(ctx.getImageData(x, y, w, h).data) };
  }, rect);
}

/** The left half of a row of `#board-canvas`, one device pixel high, at CSS `y` (E16 shake sample). */
export function boardRow(page: Page, layout: Layout, y: number): Promise<Snapshot> {
  // A height below one device pixel reads exactly one row.
  return boardSnapshot(page, { x: 0, y, width: layout.cx, height: 0.1 });
}

/** Pixels of two snapshots of the same rectangle whose channels differ by more than 8. */
export function changedPixels(a: Snapshot, b: Snapshot): number {
  if (a.data.length !== b.data.length) throw new Error("snapshots of different rectangles");
  let changed = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      if (Math.abs((a.data[i + c] ?? 0) - (b.data[i + c] ?? 0)) > TOLERANCE) {
        changed++;
        break;
      }
    }
  }
  return changed;
}
