// Glow sprites: every glowing shape of the board drawn once with shadowBlur on a plain
// canvas, so the frame path only copies them with drawImage (no shadowBlur, no filter).
import type { Layout } from "../layout.ts";
import { PALETTES, type PaletteId } from "./palettes.ts";

export const BACKGROUND = "#0b0618";
export const JOKER = "#ffffff";

const HALF_WEDGE = Math.PI / 6;
/** Gap between neighbouring wedges as a share of the wedge radius. */
const GAP_FRACTION = 0.05;
/** Glow radius as a share of the board size, at least MIN_GLOW_PX. */
const GLOW_FRACTION = 0.022;
const MIN_GLOW_PX = 3;

/**
 * A pre-rendered shape on its own canvas at the pixel ratio `dpr`. The shape's anchor
 * (wedge tip, star or cleaner centre) sits at (ax, ay) CSS px from the canvas's top left
 * corner; width and height are the canvas size in CSS px.
 */
export interface Sprite {
  canvas: HTMLCanvasElement;
  ax: number;
  ay: number;
  width: number;
  height: number;
}

/**
 * All glow sprites of one layout and pixel ratio. Wedges point to 12 o'clock with their
 * tip (the ring or board centre) as anchor; rotate them to the slot angle when drawing.
 */
export interface Sprites {
  size: number;
  dpr: number;
  palette: PaletteId;
  /** False: built without shadowBlur (reduced effects). */
  glow: boolean;
  /** Filled ring slot per palette colour. */
  slot: readonly Sprite[];
  /** Filled ring slot of a joker: white wedge with a small star in the background colour. */
  jokerSlot: Sprite;
  /** Current segment in the centre per palette colour. */
  centre: readonly Sprite[];
  /** Current joker in the centre: a white five-pointed star. */
  joker: Sprite;
  /** Current cleaner in the centre: a white circle with a diagonal wiper line. */
  cleaner: Sprite;
}

/**
 * Path of a 60° wedge around `angle` (0 = 12 o'clock, clockwise) with its tip at (x, y),
 * moved outwards along its bisector so that neighbours keep a small gap.
 */
export function wedgePath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  r: number,
): void {
  const gap = GAP_FRACTION * r;
  const tipX = x + gap * Math.sin(angle);
  const tipY = y - gap * Math.cos(angle);
  const start = angle - HALF_WEDGE - Math.PI / 2; // canvas angles start at 3 o'clock
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.arc(tipX, tipY, r - gap, start, start + 2 * HALF_WEDGE);
  ctx.closePath();
}

/** Path of a five-pointed star centred at (x, y) with outer radius r, one point up. */
function starPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const inner = r * 0.4;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : inner;
    const a = (i * Math.PI) / 5;
    const px = x + radius * Math.sin(a);
    const py = y - radius * Math.cos(a);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/**
 * Builds one sprite: a snug canvas around the box (left, top, width, height) relative to
 * the anchor, widened by the glow, with `paint` drawing around the anchor at (0, 0).
 * The glow is the shape drawn twice with shadowBlur in `colour`; a glow of 0 draws the
 * shape without shadowBlur and without padding.
 */
function makeSprite(
  dpr: number,
  glow: number,
  colour: string,
  box: { left: number; top: number; width: number; height: number },
  paint: (ctx: CanvasRenderingContext2D, pass: number) => void,
): Sprite {
  const pad = glow * 2;
  const width = box.width + 2 * pad;
  const height = box.height + 2 * pad;
  const ax = pad - box.left;
  const ay = pad - box.top;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width * dpr));
  canvas.height = Math.max(1, Math.ceil(height * dpr));
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, ax * dpr, ay * dpr);
    if (glow > 0) {
      ctx.shadowColor = colour;
      ctx.shadowBlur = glow * dpr; // shadowBlur ignores the transform
      paint(ctx, 0);
      ctx.shadowBlur = glow * dpr * 0.4;
    }
    paint(ctx, 1);
  }
  return { canvas, ax, ay, width: canvas.width / dpr, height: canvas.height / dpr };
}

/** Box of a wedge pointing up with its tip at the anchor. */
function wedgeBox(r: number): { left: number; top: number; width: number; height: number } {
  const half = r * Math.sin(HALF_WEDGE);
  return { left: -half, top: -r, width: 2 * half, height: r };
}

function wedgeSprite(
  dpr: number,
  glow: number,
  r: number,
  colour: string,
  starColour?: string,
): Sprite {
  return makeSprite(dpr, glow, colour, wedgeBox(r), (ctx, pass) => {
    wedgePath(ctx, 0, 0, 0, r);
    ctx.fillStyle = colour;
    ctx.fill();
    if (starColour && pass === 1) {
      ctx.shadowBlur = 0;
      starPath(ctx, 0, -r * 0.6, r * 0.2);
      ctx.fillStyle = starColour;
      ctx.fill();
    }
  });
}

function starSprite(dpr: number, glow: number, r: number): Sprite {
  return makeSprite(dpr, glow, JOKER, { left: -r, top: -r, width: 2 * r, height: 2 * r }, (ctx) => {
    starPath(ctx, 0, 0, r);
    ctx.fillStyle = JOKER;
    ctx.fill();
  });
}

function cleanerSprite(dpr: number, glow: number, r: number): Sprite {
  const lineWidth = Math.max(2, r * 0.14);
  const outer = r + lineWidth;
  const box = { left: -outer, top: -outer, width: 2 * outer, height: 2 * outer };
  return makeSprite(dpr, glow, JOKER, box, (ctx) => {
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.strokeStyle = JOKER;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 2 * Math.PI);
    ctx.stroke();
    const d = r * 0.6;
    ctx.beginPath();
    ctx.moveTo(-d, d);
    ctx.lineTo(d, -d);
    ctx.stroke();
  });
}

/**
 * Glow sprites built once per layout, pixel ratio and palette with shadowBlur on plain
 * canvases (no ctx.filter). `withGlow` false draws every shape without shadowBlur.
 */
export function buildSprites(l: Layout, dpr: number, palette: PaletteId, withGlow = true): Sprites {
  const colours = PALETTES[palette];
  const glow = withGlow ? Math.max(MIN_GLOW_PX, l.size * GLOW_FRACTION) : 0;
  const centreR = l.centreRadius * 0.9;
  return {
    size: l.size,
    dpr,
    palette,
    glow: withGlow,
    slot: colours.map((c) => wedgeSprite(dpr, glow, l.ringRadius, c)),
    jokerSlot: wedgeSprite(dpr, glow, l.ringRadius, JOKER, BACKGROUND),
    centre: colours.map((c) => wedgeSprite(dpr, glow, centreR, c)),
    joker: starSprite(dpr, glow, l.centreRadius * 0.75),
    cleaner: cleanerSprite(dpr, glow, l.centreRadius * 0.6),
  };
}

/**
 * Copies a sprite with its anchor at (x, y) CSS px, rotated by `angle` (0 = 12 o'clock,
 * clockwise), using setTransform instead of save/restore. Leaves the transform changed.
 */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  dpr: number,
  x: number,
  y: number,
  angle = 0,
): void {
  const cos = Math.cos(angle) * dpr;
  const sin = Math.sin(angle) * dpr;
  ctx.setTransform(cos, sin, -sin, cos, x * dpr, y * dpr);
  ctx.drawImage(sprite.canvas, -sprite.ax, -sprite.ay, sprite.width, sprite.height);
}
