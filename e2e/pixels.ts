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
