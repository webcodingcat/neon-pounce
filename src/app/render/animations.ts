// Short visual effects of the game's events, timed by the frame timestamp. They read the
// state a step started from and never change the state or delay input.
import type { GameEvent, GameState, Piece, Position, RingIndex, Slot } from "../../core/index.ts";
import type { Swipe } from "../input.ts";
import { type Layout, ringCentre, slotAngle } from "../layout.ts";
import { PALETTES } from "./palettes.ts";
import { drawSprite, JOKER, type Sprite, type Sprites } from "./sprites.ts";

const DANGER = "#ff3d6e";
const PLACE_MS = 120;
const MISTAP_MS = 150;
const CLEAR_MS = 400;
/** Share of a clear spent on the white flash before the burst flies out. */
const FLASH_SHARE = 0.3;
const FLY_OFF_MS = 150;
const CENTRE_FLASH_MS = 150;
const POPUP_MS = 700;
/** Rise of the score pop-up in CSS px. */
const POPUP_RISE = 40;
const POPUP_FONT = 'bold 20px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
/** Glow of the pop-up text: translucent strokes, widest first, under the fill. */
const POPUP_GLOW = [
  { width: 10, alpha: 0.12 },
  { width: 6, alpha: 0.2 },
  { width: 3, alpha: 0.35 },
] as const;
const SHAKE_MS = 250;
/** Largest board shake in CSS px, at the start of the shake. */
const SHAKE_PX = 6;

interface Animation {
  start: number;
  duration: number;
  /** Board shake: draws nothing, moves the board through `offset`. */
  shake?: boolean;
  /** Draws the animation at progress p in 0..1. */
  draw(ctx: CanvasRenderingContext2D, l: Layout, s: Sprites, p: number): void;
}

export interface Animations {
  /** Adds the animations of one step; `before` is the state the step started from. */
  push(events: readonly GameEvent[], before: GameState, now: number, swipe?: Swipe): void;
  /** True while any animation still runs at `now` (the frame loop keeps drawing). */
  active(now: number): boolean;
  draw(ctx: CanvasRenderingContext2D, l: Layout, sprites: Sprites, now: number): void;
  clear(): void;
  /**
   * On: push keeps only the mis-tap red flash (without the ring shaking) and the red
   * centre flash of a lost piece; flight, burst, discard flight, score pop-up and board
   * shake are not added. setReduced(true) also clears the running list.
   */
  setReduced(on: boolean): void;
  /** Board shake at `now` in CSS px; { dx: 0, dy: 0 } when no shake runs. */
  offset(now: number): { dx: number; dy: number };
}

function slotSprite(s: Sprites, slot: Slot): Sprite | null {
  if (slot === null) return null;
  return slot.kind === "joker" ? s.jokerSlot : (s.slot[slot.colour] ?? null);
}

/** The ring sprite of the piece once placed; a cleaner never lands in a slot. */
function placedSlot(piece: Piece): Slot {
  if (piece.kind === "segment") return { kind: "segment", colour: piece.colour };
  return piece.kind === "joker" ? { kind: "joker" } : null;
}

function centreSprite(s: Sprites, piece: Piece): Sprite | null {
  if (piece.kind === "segment") return s.centre[piece.colour] ?? null;
  return piece.kind === "joker" ? s.joker : s.cleaner;
}

/** Filled circle in `colour` at the given opacity, then opacity back to 1. */
function flashCircle(
  ctx: CanvasRenderingContext2D,
  s: Sprites,
  x: number,
  y: number,
  r: number,
  colour: string,
  alpha: number,
): void {
  ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function placement(before: GameState, ring: RingIndex, position: Position): Animation["draw"] {
  const slot = placedSlot(before.current);
  const angle = slotAngle(position);
  return (ctx, l, s, p) => {
    const sprite = slotSprite(s, slot);
    if (!sprite) return;
    const c = ringCentre(l, ring);
    const e = 1 - (1 - p) * (1 - p);
    drawSprite(ctx, sprite, s.dpr, l.cx + (c.x - l.cx) * e, l.cy + (c.y - l.cy) * e, angle);
  };
}

/** Red flash of a mis-tapped ring; `jiggle` shakes it sideways. */
function mistap(ring: RingIndex, jiggle: boolean): Animation["draw"] {
  return (ctx, l, s, p) => {
    const c = ringCentre(l, ring);
    const dx = jiggle ? Math.sin(p * 6 * Math.PI) * (1 - p) * l.ringRadius * 0.12 : 0;
    flashCircle(ctx, s, c.x + dx, c.y, l.ringRadius, DANGER, 0.45 * (1 - p));
    ctx.globalAlpha = 1 - p;
    ctx.strokeStyle = DANGER;
    ctx.lineWidth = Math.max(2, l.size * 0.008);
    ctx.beginPath();
    ctx.arc(c.x + dx, c.y, l.ringRadius, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
}

/** Colour of a single-colour ring: its first segment's palette colour, white for jokers only. */
function ringColour(s: Sprites, slots: readonly Slot[]): string {
  for (const slot of slots) {
    if (slot?.kind === "segment") return PALETTES[s.palette][slot.colour] ?? JOKER;
  }
  return JOKER;
}

/**
 * The ring flashes white (a single-colour ring also in its colour), then its slots fly
 * outwards and fade.
 */
function burst(slots: readonly Slot[], ring: RingIndex, single: boolean): Animation["draw"] {
  return (ctx, l, s, p) => {
    const c = ringCentre(l, ring);
    if (p < FLASH_SHARE) {
      const a = 1 - p / FLASH_SHARE;
      if (single) flashCircle(ctx, s, c.x, c.y, l.ringRadius * 1.25, ringColour(s, slots), 0.6 * a);
      flashCircle(ctx, s, c.x, c.y, l.ringRadius * 1.05, JOKER, 0.9 * a);
    }
    const q = Math.max(0, (p - FLASH_SHARE) / (1 - FLASH_SHARE));
    const distance = (1 - (1 - q) * (1 - q)) * l.ringRadius * 1.3;
    ctx.globalAlpha = 1 - q;
    slots.forEach((slot, position) => {
      const sprite = slotSprite(s, slot);
      if (!sprite) return;
      const angle = slotAngle(position as Position);
      drawSprite(
        ctx,
        sprite,
        s.dpr,
        c.x + distance * Math.sin(angle),
        c.y - distance * Math.cos(angle),
        angle,
      );
    });
    ctx.globalAlpha = 1;
  };
}

/** "+<points>" rising from the ring centre and fading; white with a stroked glow. */
function popUp(text: string, ring: RingIndex): Animation["draw"] {
  return (ctx, l, s, p) => {
    const c = ringCentre(l, ring);
    const y = c.y - POPUP_RISE * (1 - (1 - p) * (1 - p));
    const fade = 1 - p * p;
    ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    ctx.font = POPUP_FONT;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = JOKER;
    ctx.fillStyle = JOKER;
    for (const layer of POPUP_GLOW) {
      ctx.globalAlpha = layer.alpha * fade;
      ctx.lineWidth = layer.width;
      ctx.strokeText(text, c.x, y);
    }
    ctx.globalAlpha = fade;
    ctx.fillText(text, c.x, y);
    ctx.globalAlpha = 1;
  };
}

function noDraw(): void {}

function flyOff(piece: Piece, swipe: Swipe | undefined): Animation["draw"] {
  const length = swipe ? Math.hypot(swipe.dx, swipe.dy) : 0;
  const ux = length > 0 && swipe ? swipe.dx / length : 1;
  const uy = length > 0 && swipe ? swipe.dy / length : 0;
  const angle = piece.kind === "segment" ? slotAngle(piece.position) : 0;
  return (ctx, l, s, p) => {
    const sprite = centreSprite(s, piece);
    if (!sprite) return;
    const d = p * p * l.size * 0.6;
    ctx.globalAlpha = 1 - p;
    drawSprite(ctx, sprite, s.dpr, l.cx + ux * d, l.cy + uy * d, angle);
    ctx.globalAlpha = 1;
  };
}

function centreFlash(): Animation["draw"] {
  return (ctx, l, s, p) => flashCircle(ctx, s, l.cx, l.cy, l.centreRadius, DANGER, 0.6 * (1 - p));
}

export function createAnimations(): Animations {
  let list: Animation[] = [];
  let reduced = false;
  const add = (now: number, duration: number, draw: Animation["draw"]): void => {
    list.push({ start: now, duration, draw });
  };

  return {
    push(events, before, now, swipe) {
      const placed = events.find((e) => e.type === "placed");
      for (const e of events) {
        switch (e.type) {
          case "placed":
            if (!reduced) add(now, PLACE_MS, placement(before, e.ring, e.position));
            break;
          case "mistap":
            add(now, MISTAP_MS, mistap(e.ring, !reduced));
            break;
          case "ringCleared": {
            if (reduced) break;
            // The ring before the step plus the piece that completed it.
            const slots = [...(before.rings[e.ring] ?? [])];
            if (placed?.type === "placed" && placed.ring === e.ring) {
              slots[placed.position] = placedSlot(before.current);
            }
            add(now, CLEAR_MS, burst(slots, e.ring, e.singleColour));
            if (e.points > 0) {
              const text = e.singleColour ? `+${e.points} \u00d73` : `+${e.points}`;
              add(now, POPUP_MS, popUp(text, e.ring));
            }
            break;
          }
          case "discarded":
            if (!reduced) add(now, FLY_OFF_MS, flyOff(before.current, swipe));
            break;
          case "gaveUp":
            if (!reduced) add(now, FLY_OFF_MS, flyOff(before.current, swipe));
            add(now, CENTRE_FLASH_MS, centreFlash());
            break;
          case "lifeLost":
            if (!reduced) list.push({ start: now, duration: SHAKE_MS, draw: noDraw, shake: true });
            break;
          case "timeout":
            add(now, CENTRE_FLASH_MS, centreFlash());
            break;
          default:
            break;
        }
      }
    },
    active(now) {
      return list.some((a) => now < a.start + a.duration);
    },
    draw(ctx, l, sprites, now) {
      list = list.filter((a) => now < a.start + a.duration);
      for (const a of list) {
        const p = Math.min(1, Math.max(0, (now - a.start) / a.duration));
        a.draw(ctx, l, sprites, p);
      }
    },
    clear() {
      list = [];
    },
    setReduced(on) {
      reduced = on;
      if (on) list = [];
    },
    offset(now) {
      const shake = list.find((a) => a.shake && now >= a.start && now < a.start + a.duration);
      if (!shake) return { dx: 0, dy: 0 };
      const p = (now - shake.start) / shake.duration;
      const amplitude = (1 - p) * SHAKE_PX;
      // Cosine: the largest offset is at p = 0, in the frame of the lost life.
      return {
        dx: amplitude * Math.cos(p * 8 * Math.PI),
        dy: amplitude * 0.5 * Math.sin(p * 6 * Math.PI),
      };
    },
  };
}
