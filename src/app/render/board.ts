// Draws the neon board on the canvas; reads the state, never changes it.
// Glowing shapes are copied from pre-rendered sprites; the frame path uses no shadowBlur or filter.
import {
  type GameState,
  levelInfo,
  type Position,
  type RingIndex,
  type Slot,
} from "../../core/index.ts";
import { computeLayout, type Layout, ringCentre, slotAngle } from "../layout.ts";
import type { Animations } from "./animations.ts";
import { DEFAULT_PALETTE, type PaletteId } from "./palettes.ts";
import {
  BACKGROUND,
  buildSprites,
  drawSprite,
  type Sprite,
  type Sprites,
  wedgePath,
} from "./sprites.ts";

const OUTLINE = "#3b2a66";
const TIMER = "#22e6ff";
const TIMER_LOW = "#ff3d6e";
/** Below this remaining time the timer arc turns red. */
const TIMER_LOW_MS = 1000;
/** Highest pixel ratio of the backing store and the sprites. */
const MAX_DPR = 2;
/** Glow layers under the sharp timer arc: width factor and opacity, widest first. */
const TIMER_GLOW = [
  { width: 4, alpha: 0.12 },
  { width: 2.5, alpha: 0.22 },
  { width: 1.6, alpha: 0.4 },
] as const;

/** Ring indices and slot positions share the range 0..5. */
const INDICES: (Position & RingIndex)[] = [0, 1, 2, 3, 4, 5];

/** Sprites of the current layout, pixel ratio and palette; rebuilt when any changes. */
let sprites: Sprites | null = null;
/** Palette of the board's segments. */
let palette: PaletteId = DEFAULT_PALETTE;

/** Reduced effects: sprites without glow and the timer arc without its glow layers. */
let reduced = false;

/** On: sprites without glow and the timer arc without its glow layers, from the next frame. */
export function setReducedEffects(on: boolean): void {
  reduced = on;
}

/** Colours the board's segments with `id` from the next frame. */
export function setPalette(id: PaletteId): void {
  palette = id;
}

function pixelRatio(): number {
  return Math.min(window.devicePixelRatio || 1, MAX_DPR);
}

function spritesFor(l: Layout, dpr: number): Sprites {
  if (
    !sprites ||
    sprites.size !== l.size ||
    sprites.dpr !== dpr ||
    sprites.palette !== palette ||
    sprites.glow === reduced
  ) {
    sprites = buildSprites(l, dpr, palette, !reduced);
  }
  return sprites;
}

/** Backing store at CSS size × min(devicePixelRatio, 2); rebuilds the glow sprites. */
export function resizeCanvas(canvas: HTMLCanvasElement, width: number, height: number): void {
  const dpr = pixelRatio();
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  sprites = buildSprites(computeLayout(width, height), dpr, palette, !reduced);
}

/**
 * Remaining time as an arc around the centre disc: the full circle is the full
 * time of the level; the arc shrinks clockwise, its end stays at 12 o'clock.
 * Its glow is a few wider translucent strokes under the sharp arc, left out with reduced effects.
 */
function drawTimer(ctx: CanvasRenderingContext2D, l: Layout, state: GameState): void {
  if (state.timerMs === null) return;
  const share = state.timerMs / levelInfo(state.level).timerMs;
  const top = -Math.PI / 2;
  const width = Math.max(2, l.centreRadius * 0.08);
  ctx.beginPath();
  ctx.arc(l.cx, l.cy, l.centreRadius + width, top + (1 - share) * 2 * Math.PI, top + 2 * Math.PI);
  ctx.lineCap = "round";
  ctx.strokeStyle = state.timerMs < TIMER_LOW_MS ? TIMER_LOW : TIMER;
  for (const layer of reduced ? [] : TIMER_GLOW) {
    ctx.globalAlpha = layer.alpha;
    ctx.lineWidth = width * layer.width;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineCap = "butt";
  ctx.lineWidth = width;
  ctx.stroke();
}

function slotSprite(s: Sprites, slot: Slot): Sprite | null {
  if (slot === null) return null;
  return slot.kind === "joker" ? s.jokerSlot : (s.slot[slot.colour] ?? null);
}

/** Outlines of every slot and the centre disc, without glow, in CSS px. */
export function drawOutlines(ctx: CanvasRenderingContext2D, l: Layout): void {
  ctx.lineWidth = Math.max(1, l.size * 0.006);
  ctx.lineJoin = "round";
  ctx.strokeStyle = OUTLINE;
  for (const ring of INDICES) {
    const c = ringCentre(l, ring);
    for (const p of INDICES) {
      wedgePath(ctx, c.x, c.y, slotAngle(p), l.ringRadius);
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.arc(l.cx, l.cy, l.centreRadius, 0, 2 * Math.PI);
  ctx.stroke();
}

/**
 * Draws the board of `state`, then the animations running at `now`, then the timer arc,
 * all moved by the board shake; the background stays in place.
 */
export function drawBoard(
  canvas: HTMLCanvasElement,
  board: Layout,
  state: GameState,
  anims: Animations,
  now: number,
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = pixelRatio();
  const s = spritesFor(board, dpr);
  ctx.globalCompositeOperation = "source-over";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);

  // The shake translates everything after the background: every shape below is placed
  // through the layout, so the shifted layout moves them all alike.
  const o = anims.offset(now);
  const l =
    o.dx === 0 && o.dy === 0 ? board : { ...board, cx: board.cx + o.dx, cy: board.cy + o.dy };

  drawOutlines(ctx, l);

  // Glowing shapes add their light to the board.
  ctx.globalCompositeOperation = "lighter";
  for (const ring of INDICES) {
    const slots = state.rings[ring] ?? [];
    const c = ringCentre(l, ring);
    for (const p of INDICES) {
      const sprite = slotSprite(s, slots[p] ?? null);
      if (sprite) drawSprite(ctx, sprite, dpr, c.x, c.y, slotAngle(p));
    }
  }

  const piece = state.current;
  const centre =
    piece.kind === "segment"
      ? s.centre[piece.colour]
      : piece.kind === "joker"
        ? s.joker
        : s.cleaner;
  if (centre) {
    const angle = piece.kind === "segment" ? slotAngle(piece.position) : 0;
    drawSprite(ctx, centre, dpr, l.cx, l.cy, angle);
  }

  anims.draw(ctx, l, s, now);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawTimer(ctx, l, state);
}
