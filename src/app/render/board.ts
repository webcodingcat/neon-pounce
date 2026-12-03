// Draws the board flat (no glow) on the canvas; reads the state, never changes it.
import type { GameState, Position, RingIndex, Slot } from "../../core/index.ts";
import { type Layout, ringCentre, slotAngle } from "../layout.ts";

const BACKGROUND = "#0b0618";
const OUTLINE = "#3b2a66";
const JOKER = "#ffffff";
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
  }
}
