import { describe, expect, it } from "vitest";
import { type GameEvent, type GameState, newGame, type RingIndex } from "../../core/index.ts";
import type { Swipe } from "../input.ts";
import { computeLayout, type Layout, ringCentre } from "../layout.ts";
import { createAnimations } from "./animations.ts";
import type { Sprite, Sprites } from "./sprites.ts";

/** One recorded canvas call; arc centres are mapped through the current transform. */
interface Call {
  name: string;
  args: unknown[];
  /** Arc centre in device px (dpr 1, so CSS px) after the transform. */
  at?: { x: number; y: number };
}

type Matrix = [number, number, number, number, number, number];

function multiply(m: Matrix, n: Matrix): Matrix {
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}

/** A fake 2D context that records every call and tracks the transform. */
function recordingContext(): { ctx: CanvasRenderingContext2D; calls: Call[] } {
  const calls: Call[] = [];
  let m: Matrix = [1, 0, 0, 1, 0, 0];
  const stack: Matrix[] = [];
  const gradient = { addColorStop: () => {} };
  const special: Record<string, (...args: number[]) => unknown> = {
    setTransform: (a = 1, b = 0, c = 0, d = 1, e = 0, f = 0) => {
      m = [a, b, c, d, e, f];
    },
    resetTransform: () => {
      m = [1, 0, 0, 1, 0, 0];
    },
    transform: (a = 1, b = 0, c = 0, d = 1, e = 0, f = 0) => {
      m = multiply(m, [a, b, c, d, e, f]);
    },
    translate: (x = 0, y = 0) => {
      m = multiply(m, [1, 0, 0, 1, x, y]);
    },
    scale: (x = 1, y = 1) => {
      m = multiply(m, [x, 0, 0, y, 0, 0]);
    },
    rotate: (r = 0) => {
      m = multiply(m, [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]);
    },
    save: () => {
      stack.push(m);
    },
    restore: () => {
      m = stack.pop() ?? m;
    },
    measureText: () => ({ width: 0 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    getTransform: () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }),
  };
  const props: Record<string | symbol, unknown> = {};
  const ctx = new Proxy(props, {
    get(target, name) {
      if (typeof name !== "string") return undefined;
      if (name in target) return target[name];
      return (...args: unknown[]) => {
        const call: Call = { name, args };
        if (name === "arc" || name === "ellipse") {
          const x = Number(args[0]);
          const y = Number(args[1]);
          call.at = { x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] };
        }
        calls.push(call);
        return special[name]?.(...(args as number[]));
      };
    },
    set(target, name, value) {
      target[name] = value;
      calls.push({ name: `set ${String(name)}`, args: [value] });
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, calls };
}

function fakeSprite(): Sprite {
  return { canvas: {} as HTMLCanvasElement, ax: 10, ay: 20, width: 20, height: 24 };
}

function fakeSprites(l: Layout): Sprites {
  const six = () => [0, 1, 2, 3, 4, 5].map(fakeSprite);
  return {
    size: l.size,
    dpr: 1,
    palette: "arcade",
    slot: six(),
    jokerSlot: fakeSprite(),
    centre: six(),
    joker: fakeSprite(),
    cleaner: fakeSprite(),
    glow: true,
  };
}

const RING: RingIndex = 2;
const NOW = 1000;
const STEP_MS = 5;
const SPAN_MS = 800;

function state(): GameState {
  const s = newGame(7);
  s.current = { kind: "segment", position: 0, colour: 1 };
  s.rings[RING] = [0, 1, 2, 3, 4, 5].map(() => ({ kind: "segment", colour: 1 }) as const);
  return s;
}

interface Run {
  /** Calls per frame, sampled every STEP_MS from the push. */
  frames: Call[][];
  offsets: { dx: number; dy: number }[];
}

function run(events: GameEvent[], reduced: boolean, l: Layout, swipe?: Swipe): Run {
  const anims = createAnimations();
  anims.setReduced(reduced);
  anims.push(events, state(), NOW, swipe);
  const sprites = fakeSprites(l);
  const frames: Call[][] = [];
  const offsets: { dx: number; dy: number }[] = [];
  for (let t = NOW; t <= NOW + SPAN_MS; t += STEP_MS) {
    const { ctx, calls } = recordingContext();
    anims.draw(ctx, l, sprites, t);
    frames.push(calls);
    offsets.push(anims.offset(t));
  }
  return { frames, offsets };
}

function all(r: Run): Call[] {
  return r.frames.flat();
}

function named(r: Run, ...names: string[]): Call[] {
  return all(r).filter((c) => names.includes(c.name));
}

function arcs(r: Run): { x: number; y: number }[] {
  return all(r).flatMap((c) => (c.at ? [c.at] : []));
}

const layout = computeLayout(400, 800);
const ring = ringCentre(layout, RING);
const swipe: Swipe = { dx: 120, dy: 0 };

interface Case {
  name: string;
  events: GameEvent[];
  /** Holds with reduced effects off: the effect appears. */
  seen(r: Run): void;
  /** Holds with reduced effects on. */
  reduced(r: Run): void;
}

const cases: Case[] = [
  {
    name: "placed",
    events: [{ type: "placed", ring: RING, position: 0, points: 10 }],
    seen: (r) => expect(named(r, "drawImage").length).toBeGreaterThan(0),
    reduced: (r) => expect(named(r, "drawImage")).toEqual([]),
  },
  {
    name: "mistap",
    events: [{ type: "mistap", ring: RING, penaltyMs: 500 }],
    seen: (r) => {
      const shifted = arcs(r).filter((p) => Math.abs(p.x - ring.x) > 0.5);
      expect(shifted.length).toBeGreaterThan(0);
    },
    reduced: (r) => {
      const centres = arcs(r);
      expect(centres.length).toBeGreaterThan(0);
      for (const p of centres) {
        expect(p.x).toBeCloseTo(ring.x, 3);
        expect(p.y).toBeCloseTo(ring.y, 3);
      }
    },
  },
  {
    name: "single-colour ringCleared",
    events: [
      {
        type: "ringCleared",
        ring: RING,
        singleColour: true,
        byCleaner: false,
        combo: 1,
        points: 180,
      },
    ],
    seen: (r) => {
      expect(named(r, "drawImage").length).toBeGreaterThan(0);
      expect(named(r, "fillText").length).toBeGreaterThan(0);
    },
    reduced: (r) => {
      expect(named(r, "drawImage")).toEqual([]);
      expect(named(r, "fillText", "strokeText")).toEqual([]);
    },
  },
  {
    name: "discarded",
    events: [{ type: "discarded" }],
    seen: (r) => expect(named(r, "drawImage").length).toBeGreaterThan(0),
    reduced: (r) => expect(named(r, "drawImage")).toEqual([]),
  },
  {
    name: "gaveUp",
    events: [{ type: "gaveUp" }],
    seen: (r) => expect(named(r, "drawImage").length).toBeGreaterThan(0),
    reduced: (r) => {
      expect(named(r, "drawImage")).toEqual([]);
      expect(named(r, "fill", "stroke").length).toBeGreaterThan(0);
    },
  },
  {
    name: "lifeLost",
    events: [{ type: "lifeLost", livesLeft: 2 }],
    seen: (r) => {
      expect(r.offsets.some((o) => o.dx !== 0 || o.dy !== 0)).toBe(true);
    },
    reduced: (r) => {
      for (const o of r.offsets) expect(o.dx === 0 && o.dy === 0).toBe(true);
    },
  },
];

describe("Animations", () => {
  describe("AV_06", () => {
    it.each(cases)("$name", (c) => {
      c.seen(run(c.events, false, layout, swipe));
      c.reduced(run(c.events, true, layout, swipe));
    });
  });
});
