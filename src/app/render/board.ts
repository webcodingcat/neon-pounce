// Draws the board flat (no glow) on the canvas; reads the state, never changes it.
import {
  type GameState,
  levelInfo,
  type Position,
  type RingIndex,
  type Slot,
} from "../../core/index.ts";
import { type Layout, ringCentre, slotAngle } from "../layout.ts";

const BACKGROUND = "#0b0618";
const OUTLINE = "#3b2a66";
const JOKER = "#ffffff";
const TIMER = "#22e6ff";
const TIMER_LOW = "#ff3d6e";
/** Below this remaining time the timer arc turns red. */
const TIMER_LOW_MS = 1000;
/** Segment palette of UI-SPEC.md, indexed by the core's `Colour`. */
const PALETTE = ["#22e6ff", "#ff3df2", "#ffe23d", "#7dff3d", "#ff8a1f", "#9b6bff"] as const;

/** Ring indices and slot positions share the range 0..5. */
const INDICES: (Position & RingIndex)[] = [0, 1, 2, 3, 4, 5];
const HALF_WEDGE = Math.PI / 6;
/** Gap between neighbouring wedges as a share of the wedge radius. */
const GAP_FRACTION = 0.05;

/** Sizes the canvas backing store to its CSS size times the device pixel ratio. */
export function resizeCanvas(canvas: HTMLCanvasElement, width: number, height: number): void {
  const dpr = window.devicePixelRatio || 1;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
}

/**
 * A 60° wedge around `angle` (0 = 12 o'clock, clockwise) with its tip at (x, y),
 * moved outwards along its bisector so that neighbours keep a small gap.
 */
function wedge(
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

/**
 * Remaining time as an arc around the centre disc: the full circle is the full
 * time of the level; the arc shrinks clockwise, its end stays at 12 o'clock.
 */
function drawTimer(ctx: CanvasRenderingContext2D, l: Layout, state: GameState): void {
  if (state.timerMs === null) return;
  const share = state.timerMs / levelInfo(state.level).timerMs;
  const top = -Math.PI / 2;
  const width = Math.max(2, l.centreRadius * 0.08);
  ctx.beginPath();
  ctx.arc(l.cx, l.cy, l.centreRadius + width, top + (1 - share) * 2 * Math.PI, top + 2 * Math.PI);
  ctx.lineWidth = width;
  ctx.lineCap = "butt";
  ctx.strokeStyle = state.timerMs < TIMER_LOW_MS ? TIMER_LOW : TIMER;
  ctx.stroke();
}

/** A five-pointed star centred at (x, y) with outer radius r, one point up. */
function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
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

/** Cleaner: a white circle with a diagonal wiper line. */
function drawCleaner(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const lineWidth = Math.max(2, r * 0.14);
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.strokeStyle = JOKER;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.stroke();
  const d = r * 0.6;
  ctx.beginPath();
  ctx.moveTo(x - d, y + d);
  ctx.lineTo(x + d, y - d);
  ctx.stroke();
}

function slotFill(slot: Slot): string | null {
  if (slot === null) return null;
  return slot.kind === "joker" ? JOKER : (PALETTE[slot.colour] ?? null);
}

export function drawBoard(canvas: HTMLCanvasElement, l: Layout, state: GameState): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);
  ctx.lineWidth = Math.max(1, l.size * 0.006);
  ctx.lineJoin = "round";

  for (const ring of INDICES) {
    const slots = state.rings[ring] ?? [];
    const c = ringCentre(l, ring);
    for (const p of INDICES) {
      wedge(ctx, c.x, c.y, slotAngle(p), l.ringRadius);
      const fill = slotFill(slots[p] ?? null);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.strokeStyle = OUTLINE;
      ctx.stroke();
      if (slots[p]?.kind === "joker") {
        // Small star in the background colour inside the white wedge.
        const a = slotAngle(p);
        const d = l.ringRadius * 0.6;
        star(ctx, c.x + d * Math.sin(a), c.y - d * Math.cos(a), l.ringRadius * 0.2);
        ctx.fillStyle = BACKGROUND;
        ctx.fill();
      }
    }
  }

  ctx.beginPath();
  ctx.arc(l.cx, l.cy, l.centreRadius, 0, 2 * Math.PI);
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();

  const piece = state.current;
  if (piece.kind === "segment") {
    wedge(ctx, l.cx, l.cy, slotAngle(piece.position), l.centreRadius * 0.9);
    ctx.fillStyle = PALETTE[piece.colour] ?? JOKER;
    ctx.fill();
  } else if (piece.kind === "joker") {
    star(ctx, l.cx, l.cy, l.centreRadius * 0.75);
    ctx.fillStyle = JOKER;
    ctx.fill();
  } else {
    drawCleaner(ctx, l.cx, l.cy, l.centreRadius * 0.6);
  }

  drawTimer(ctx, l, state);
}
