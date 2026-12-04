// Still pictures of "How to play" (UI-SPEC.md "Views"): small boards drawn with the board's
// own sprites in the chosen palette, synchronously, one per topic.
import type { Position, RingIndex } from "../../core/index.ts";
import { BOARD_MARGIN_PX, computeLayout, type Layout, ringCentre, slotAngle } from "../layout.ts";
import type { HowToTopic } from "../screens/howtoplay.ts";
import { drawOutlines } from "./board.ts";
import type { PaletteId } from "./palettes.ts";
import { BACKGROUND, buildSprites, drawSprite, type Sprite, type Sprites } from "./sprites.ts";

/** Side of a picture in CSS px. */
const PICTURE_PX = 180;
const MAX_DPR = 2;
const TIMER = "#22e6ff";
const MISTAP = "#ff3d6e";

/** A slot of the picture: ring, position and palette colour (-1 = joker). */
type Fill = [ring: number, position: number, colour: number];

interface Scene {
  ctx: CanvasRenderingContext2D;
  l: Layout;
  s: Sprites;
  dpr: number;
}

function slotPoint(l: Layout, ring: number): { x: number; y: number } {
  return ringCentre(l, ring as RingIndex);
}

function angle(position: number): number {
  return slotAngle(position as Position);
}

function fill(scene: Scene, fills: Fill[], alpha = 1): void {
  const { ctx, l, s, dpr } = scene;
  ctx.globalAlpha = alpha;
  for (const [ring, position, colour] of fills) {
    const sprite = colour < 0 ? s.jokerSlot : s.slot[colour];
    if (!sprite) continue;
    const c = slotPoint(l, ring);
    drawSprite(ctx, sprite, dpr, c.x, c.y, angle(position));
  }
  ctx.globalAlpha = 1;
}

function centre(scene: Scene, sprite: Sprite | undefined, position = 0, alpha = 1): void {
  if (!sprite) return;
  const { ctx, l, dpr } = scene;
  ctx.globalAlpha = alpha;
  drawSprite(ctx, sprite, dpr, l.cx, l.cy, angle(position));
  ctx.globalAlpha = 1;
}

/** A faint trail of `sprite` from (x0, y0) to (x1, y1), getting brighter towards the end. */
function trail(
  scene: Scene,
  sprite: Sprite | undefined,
  from: { x: number; y: number },
  to: { x: number; y: number },
  position: number,
): void {
  if (!sprite) return;
  const { ctx, dpr } = scene;
  const steps = 4;
  for (let i = 1; i <= steps; i++) {
    const t = i / (steps + 1);
    ctx.globalAlpha = 0.1 + 0.25 * t;
    drawSprite(
      ctx,
      sprite,
      dpr,
      from.x + (to.x - from.x) * t,
      from.y + (to.y - from.y) * t,
      angle(position),
    );
  }
  ctx.globalAlpha = 1;
}

/** Arc around the centre disc for `share` of the timer, ending at 12 o'clock. */
function timerArc(scene: Scene, share: number): void {
  const { ctx, l, dpr } = scene;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const width = Math.max(2, l.centreRadius * 0.08);
  const top = -Math.PI / 2;
  ctx.beginPath();
  ctx.arc(l.cx, l.cy, l.centreRadius + width, top + (1 - share) * 2 * Math.PI, top + 2 * Math.PI);
  ctx.lineWidth = width;
  ctx.strokeStyle = TIMER;
  ctx.stroke();
}

/** The circle of `ring` stroked in the mis-tap red. */
function flashRing(scene: Scene, ring: number): void {
  const { ctx, l, dpr } = scene;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const c = slotPoint(l, ring);
  ctx.beginPath();
  ctx.arc(c.x, c.y, l.ringRadius * 1.04, 0, 2 * Math.PI);
  ctx.lineWidth = Math.max(2, l.size * 0.015);
  ctx.strokeStyle = MISTAP;
  ctx.stroke();
}

/** A few slots filled on the board, so every picture looks like a game in progress. */
const SCATTER: Fill[] = [
  [0, 3, 1],
  [1, 5, 0],
  [2, 2, 2],
  [3, 0, 3],
  [4, 4, 4],
  [5, 1, 5],
];

function paint(scene: Scene, topic: HowToTopic): void {
  const { l, s } = scene;
  switch (topic) {
    case "position": {
      // The centre segment points to 3 o'clock: its spot glows faintly in every ring.
      const p = 1;
      fill(
        scene,
        [0, 1, 2, 3, 4, 5].map((ring): Fill => [ring, p, 0]),
        0.35,
      );
      centre(scene, s.centre[0], p);
      break;
    }
    case "place": {
      const p = 4;
      const ring = 2;
      fill(scene, SCATTER);
      trail(scene, s.slot[0], { x: l.cx, y: l.cy }, slotPoint(l, ring), p);
      fill(scene, [[ring, p, 0]]);
      break;
    }
    case "mistap": {
      const p = 3;
      const ring = 3;
      fill(scene, [...SCATTER, [ring, p, 2]]);
      flashRing(scene, ring);
      centre(scene, s.centre[1], p);
      timerArc(scene, 0.4);
      break;
    }
    case "discard": {
      const p = 5;
      fill(scene, SCATTER);
      const off = { x: l.cx + l.size * 0.45, y: l.cy - l.size * 0.05 };
      trail(scene, s.centre[2], { x: l.cx, y: l.cy }, off, p);
      centre(scene, s.centre[2], p, 0.5);
      break;
    }
    case "clear": {
      fill(scene, SCATTER);
      fill(
        scene,
        [0, 1, 2, 3, 4, 5].map((p): Fill => [0, p, 3]),
      );
      break;
    }
    case "joker": {
      fill(scene, [...SCATTER, [1, 0, 2], [1, 1, -1], [1, 2, 4]]);
      centre(scene, s.joker);
      break;
    }
    case "cleaner": {
      fill(scene, SCATTER);
      fill(
        scene,
        [0, 1, 2, 3, 4, 5].map((p): Fill => [4, p, p]),
        0.3,
      );
      centre(scene, s.cleaner);
      break;
    }
    case "levels": {
      // Blockade: the spot at 7 o'clock is taken in every ring.
      const p = 3;
      fill(
        scene,
        [0, 1, 2, 3, 4, 5].map((ring): Fill => [ring, p, (ring + 1) % 6]),
      );
      centre(scene, s.centre[0], p);
      timerArc(scene, 0.25);
      break;
    }
  }
}

/** Draws the still picture of `topic` on `canvas` in `palette`, synchronously; `reduced` without glow. */
export function drawHowToPicture(
  canvas: HTMLCanvasElement,
  topic: HowToTopic,
  palette: PaletteId,
  reduced = false,
): void {
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  canvas.width = Math.round(PICTURE_PX * dpr);
  canvas.height = Math.round(PICTURE_PX * dpr);
  canvas.style.width = `${PICTURE_PX}px`;
  canvas.style.height = `${PICTURE_PX}px`;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const l = { ...computeLayout(PICTURE_PX, PICTURE_PX + BOARD_MARGIN_PX), cy: PICTURE_PX / 2 };
  const scene: Scene = { ctx, l, s: buildSprites(l, dpr, palette, !reduced), dpr };
  ctx.globalCompositeOperation = "source-over";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, PICTURE_PX, PICTURE_PX);
  drawOutlines(ctx, l);
  ctx.globalCompositeOperation = "lighter";
  paint(scene, topic);
  ctx.globalCompositeOperation = "source-over";
}
