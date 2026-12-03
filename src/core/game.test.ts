import { describe, expect, it } from "vitest";
import {
  type Colour,
  type GameEvent,
  type GameState,
  type Input,
  newGame,
  type Piece,
  type Position,
  type RingIndex,
  type Slot,
  step,
  TUNING,
} from "./index.ts";

const RINGS: RingIndex[] = [0, 1, 2, 3, 4, 5];

function segmentOf(piece: Piece): { position: Position; colour: Colour } {
  if (piece.kind !== "segment") throw new Error(`expected a segment, got ${piece.kind}`);
  return piece;
}

function slotAt(state: GameState, ring: RingIndex, position: Position): Slot {
  const slots = state.rings[ring];
  if (!slots) throw new Error(`ring ${ring} missing`);
  return slots[position] ?? null;
}

// The fullest ring whose slot at the current piece's position is free, or null.
function fullestFittingRing(state: GameState): RingIndex | null {
  const { position } = segmentOf(state.current);
  let best: RingIndex | null = null;
  let bestFill = -1;
  for (const ring of RINGS) {
    if (slotAt(state, ring, position) !== null) continue;
    const fill = (state.rings[ring] ?? []).filter((s) => s !== null).length;
    if (fill > bestFill) {
      best = ring;
      bestFill = fill;
    }
  }
  return best;
}

function expectValidSegment(piece: Piece) {
  const { position, colour } = segmentOf(piece);
  expect(Number.isInteger(position)).toBe(true);
  expect(position).toBeGreaterThanOrEqual(0);
  expect(position).toBeLessThanOrEqual(5);
  expect(Number.isInteger(colour)).toBe(true);
  expect(colour).toBeGreaterThanOrEqual(0);
  expect(colour).toBeLessThan(TUNING.levels[0]?.colours ?? 0);
}

function otherColour(colour: Colour): Colour {
  return (colour === 0 ? 1 : 0) as Colour;
}

describe("Core", () => {
  describe("MOVE_01", () => {
    it.each([1, 2, 3, 42, 1234567, 0xffffffff])("seed %i", (seed) => {
      let state = newGame(seed);
      expectValidSegment(state.current);
      let spawns = 0;
      for (let i = 0; i < 300 && state.status === "playing"; i++) {
        const ring = fullestFittingRing(state);
        if (ring === null) break;
        const result = step(state, { type: "tap", ring });
        for (const event of result.events) {
          if (event.type === "spawned") {
            expectValidSegment(event.piece);
            spawns++;
          }
        }
        state = result.state;
        if (state.status === "playing") expectValidSegment(state.current);
      }
      expect(spawns).toBeGreaterThan(0);
    });
  });

  it("MOVE_02_FreeSlot", () => {
    const before = newGame(7);
    const { position, colour } = segmentOf(before.current);
    const ring: RingIndex = 3;
    expect(slotAt(before, ring, position)).toBeNull();
    const snapshot = structuredClone(before);

    const { state, events } = step(before, { type: "tap", ring });

    expect(slotAt(state, ring, position)).toEqual({ kind: "segment", colour });
    for (const r of RINGS) {
      for (let p = 0; p < 6; p++) {
        if (r === ring && p === position) continue;
        expect(slotAt(state, r, p as Position)).toEqual(slotAt(snapshot, r, p as Position));
      }
    }
    expect(events).toContainEqual(expect.objectContaining({ type: "placed", ring, position }));
  });

  it("MOVE_02_TakenSlot", () => {
    const fresh = newGame(11);
    const { position, colour } = segmentOf(fresh.current);
    const ring: RingIndex = 4;
    const rings = structuredClone(fresh.rings);
    const target = rings[ring];
    if (!target) throw new Error("ring missing");
    target[position] = { kind: "segment", colour: otherColour(colour) };
    const before: GameState = { ...fresh, rings };
    const snapshot = structuredClone(before);

    const { state } = step(before, { type: "tap", ring });

    expect(state.rings).toEqual(snapshot.rings);
    expect(state.current).toEqual(snapshot.current);
  });

  it("MOVE_09", () => {
    const fresh = newGame(5);
    const { position, colour } = segmentOf(fresh.current);
    const ring: RingIndex = 2;
    const rings = structuredClone(fresh.rings);
    const target = rings[ring];
    if (!target) throw new Error("ring missing");
    for (let p = 0; p < 6; p++) {
      if (p !== position) target[p] = { kind: "segment", colour: otherColour(colour) };
    }
    const before: GameState = { ...fresh, rings };

    const { state, events } = step(before, { type: "tap", ring });

    expect(state.rings[ring]).toEqual([null, null, null, null, null, null]);
    expect(events).toContainEqual(expect.objectContaining({ type: "ringCleared", ring }));
    const placedAt = events.findIndex((e) => e.type === "placed");
    const clearedAt = events.findIndex((e) => e.type === "ringCleared");
    expect(placedAt).toBeGreaterThanOrEqual(0);
    expect(clearedAt).toBeGreaterThan(placedAt);
  });

  it("GEN_04", () => {
    const inputs: Input[] = [];
    for (let i = 0; i < 400; i++) {
      if (i % 37 === 36) inputs.push({ type: "swipe" });
      else if (i % 41 === 40) inputs.push({ type: "tick", ms: 250 });
      else if (i % 53 === 52) inputs.push({ type: "pause" });
      else if (i % 53 === 0 && i > 0) inputs.push({ type: "resume" });
      else inputs.push({ type: "tap", ring: ((i * 7 + Math.floor(i / 6)) % 6) as RingIndex });
    }

    let a = newGame(20261203);
    let b = newGame(20261203);
    expect(b).toEqual(a);
    for (const input of inputs) {
      const ra: { state: GameState; events: GameEvent[] } = step(a, input);
      const rb: { state: GameState; events: GameEvent[] } = step(b, input);
      expect(rb.state).toEqual(ra.state);
      expect(rb.events).toEqual(ra.events);
      a = ra.state;
      b = rb.state;
    }
  });
});
