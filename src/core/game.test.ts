import { describe, expect, it } from "vitest";
import {
  type Colour,
  type GameEvent,
  type GameState,
  type Input,
  isSingleColour,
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

// A segment with a position 0..5 and a colour of the given level (default 1).
function expectValidSegment(piece: Piece, level = 1) {
  const { position, colour } = segmentOf(piece);
  expect(Number.isInteger(position)).toBe(true);
  expect(position).toBeGreaterThanOrEqual(0);
  expect(position).toBeLessThanOrEqual(5);
  expect(Number.isInteger(colour)).toBe(true);
  expect(colour).toBeGreaterThanOrEqual(0);
  expect(colour).toBeLessThan(TUNING.levels[level - 1]?.colours ?? 0);
}

// A joker or cleaner, or a valid segment of the given level.
function expectValidPiece(piece: Piece, level: number) {
  if (piece.kind !== "segment") return;
  expectValidSegment(piece, level);
}

function otherColour(colour: Colour): Colour {
  return (colour === 0 ? 1 : 0) as Colour;
}

const PENALTIES = TUNING.mistapPenaltiesMs;

function penaltyFor(mistap: number): number {
  return PENALTIES[Math.min(mistap, PENALTIES.length - 1)] ?? 0;
}

function levelRow(level: number) {
  const row = TUNING.levels[level - 1];
  if (!row) throw new Error(`level ${level} missing in TUNING`);
  return row;
}

function levelForPlacements(placements: number): number {
  let level = 1;
  TUNING.levels.forEach((row, i) => {
    if (placements >= row.fromPlacement) level = i + 1;
  });
  return level;
}

// A fresh game past its input grace, with fields overridden.
function ready(seed: number, patch: Partial<GameState> = {}): GameState {
  return { ...newGame(seed), spawnAgeMs: TUNING.graceMs, ...patch };
}

function withRing(state: GameState, ring: RingIndex, slots: Slot[]): GameState {
  const rings = structuredClone(state.rings);
  rings[ring] = slots;
  return { ...state, rings };
}

// Fills every slot of `ring` except the current segment's position, so a tap there clears it.
function readyToClear(state: GameState, ring: RingIndex, singleColour: boolean): GameState {
  const { position, colour } = segmentOf(state.current);
  const slots: Slot[] = [];
  for (let p = 0; p < 6; p++) {
    slots.push(
      p === position
        ? null
        : { kind: "segment", colour: singleColour || p % 2 === 0 ? colour : otherColour(colour) },
    );
  }
  return withRing(state, ring, slots);
}

// Takes the slot of `ring` at the current segment's position, so a tap there is a mis-tap.
function withTakenSlot(state: GameState, ring: RingIndex): GameState {
  const { position, colour } = segmentOf(state.current);
  const slots = structuredClone(state.rings[ring] ?? []);
  slots[position] = { kind: "segment", colour: otherColour(colour) };
  return withRing(state, ring, slots);
}

const EMPTY_RINGS: Slot[][] = RINGS.map(() => [null, null, null, null, null, null]);

function types(events: GameEvent[]): string[] {
  return events.map((e) => e.type);
}

function eventOf<T extends GameEvent["type"]>(
  events: GameEvent[],
  type: T,
): Extract<GameEvent, { type: T }> | undefined {
  return events.find((e): e is Extract<GameEvent, { type: T }> => e.type === type);
}

function fill(state: GameState, ring: RingIndex): number {
  return (state.rings[ring] ?? []).filter((s) => s !== null).length;
}

// A ring for the current piece: for a segment a free slot, preferring rings of its colour, then the fullest.
function chooseRing(state: GameState): RingIndex | null {
  const piece = state.current;
  if (piece.kind === "cleaner") return 0;
  let best: RingIndex | null = null;
  let bestScore = -1;
  for (const ring of RINGS) {
    const slots = state.rings[ring] ?? [];
    let score: number;
    if (piece.kind === "joker") {
      if (fill(state, ring) === 6) continue;
      score = fill(state, ring);
    } else {
      if (slots[piece.position] !== null) continue;
      const sameColour = slots.every(
        (s) => s === null || s.kind === "joker" || s.colour === piece.colour,
      );
      score = fill(state, ring) + (sameColour ? 10 : 0);
    }
    if (score > bestScore) {
      best = ring;
      bestScore = score;
    }
  }
  return best;
}

describe("Core", () => {
  describe("MOVE_01", () => {
    it.each([1, 2, 3, 42, 1234567, 0xffffffff])("seed %i", (seed) => {
      let state = newGame(seed);
      expectValidSegment(state.current);
      let spawns = 0;
      for (let i = 0; i < 300 && state.status === "playing"; i++) {
        state = step(state, { type: "tick", ms: TUNING.graceMs }).state;
        const ring =
          state.current.kind === "segment" ? fullestFittingRing(state) : chooseRing(state);
        if (ring === null) break;
        const result = step(state, { type: "tap", ring });
        for (const event of result.events) {
          if (event.type === "spawned") {
            expectValidPiece(event.piece, result.state.level);
            spawns++;
          }
        }
        state = result.state;
        if (state.status === "playing") expectValidPiece(state.current, state.level);
      }
      expect(spawns).toBeGreaterThan(0);
    });
  });

  it("MOVE_02_FreeSlot", () => {
    const before = ready(7);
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
    const fresh = ready(11);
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
    const fresh = ready(5);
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

  it("MOVE_03", () => {
    const ring: RingIndex = 4;
    let state = withTakenSlot(ready(3, { timerMs: 20000 }), ring);
    const expected = [500, 1000, 2000, 4000, 4000];
    expect(expected.map((_, i) => penaltyFor(i))).toEqual(expected);
    for (let i = 0; i < expected.length; i++) {
      const before = state;
      const result = step(before, { type: "tap", ring });
      expect(result.state.current).toEqual(before.current);
      expect(result.state.rings).toEqual(before.rings);
      expect(eventOf(result.events, "mistap")).toEqual({
        type: "mistap",
        ring,
        penaltyMs: penaltyFor(i),
      });
      expect(result.state.timerMs).toBe((before.timerMs ?? 0) - penaltyFor(i));
      state = result.state;
    }

    const free = chooseRing(state);
    if (free === null) throw new Error("no free ring");
    const placed = step(state, { type: "tap", ring: free });
    expect(eventOf(placed.events, "placed")).toBeDefined();
    let next: GameState = { ...placed.state, spawnAgeMs: TUNING.graceMs, timerMs: 20000 };
    next = withTakenSlot(next, ring === free ? 5 : ring);
    const again = step(next, { type: "tap", ring: ring === free ? 5 : ring });
    expect(eventOf(again.events, "mistap")?.penaltyMs).toBe(penaltyFor(0));
    expect(again.state.timerMs).toBe(20000 - penaltyFor(0));
  });

  it("MOVE_04", () => {
    const before = ready(4, { timerMs: 3000 });
    const { state, events } = step(before, { type: "swipe" });
    expect(types(events)).toContain("discarded");
    expect(types(events)).not.toContain("lifeLost");
    expect(types(events)).toContain("spawned");
    expect(state.discards).toBe(before.discards - 1);
    expect(state.lives).toBe(before.lives);
    expect(state.rings).toEqual(before.rings);
    expect(state.placements).toBe(before.placements);
    expect(state.spawnAgeMs).toBe(0);
  });

  it("MOVE_05", () => {
    const before = ready(5, { timerMs: 3000, discards: 0 });
    const { state, events } = step(before, { type: "swipe" });
    expect(types(events)).toContain("gaveUp");
    expect(eventOf(events, "lifeLost")).toEqual({ type: "lifeLost", livesLeft: before.lives - 1 });
    expect(types(events)).not.toContain("discarded");
    expect(types(events)).toContain("spawned");
    expect(state.lives).toBe(before.lives - 1);
    expect(state.discards).toBe(0);
    expect(state.rings).toEqual(before.rings);
    expect(state.placements).toBe(before.placements);
  });

  describe("MOVE_06", () => {
    const cases: { name: string; prepare: () => GameState; input: (s: GameState) => Input }[] = [
      {
        name: "by tick",
        prepare: () => ready(6, { timerMs: 1000 }),
        input: () => ({ type: "tick", ms: 1500 }),
      },
      {
        name: "by a mis-tap penalty larger than the remaining time",
        prepare: () => withTakenSlot(ready(6, { timerMs: penaltyFor(0) - 200 }), 1),
        input: () => ({ type: "tap", ring: 1 }),
      },
    ];
    it.each(cases)("$name", ({ prepare, input }) => {
      const before = prepare();
      const { state, events } = step(before, input(before));
      expect(types(events)).toContain("timeout");
      expect(eventOf(events, "lifeLost")).toEqual({
        type: "lifeLost",
        livesLeft: before.lives - 1,
      });
      expect(types(events)).toContain("spawned");
      expect(state.lives).toBe(before.lives - 1);
      expect(state.rings).toEqual(before.rings);
      expect(state.placements).toBe(before.placements);
      expect(state.spawnAgeMs).toBe(0);
    });
  });

  it("MOVE_07_FirstPiece", () => {
    const first = newGame(7);
    expect(first.timerMs).toBeNull();
    let state = first;
    for (const ms of [TUNING.graceMs, 10_000, 600_000]) {
      const result = step(state, { type: "tick", ms });
      expect(types(result.events)).not.toContain("timeout");
      expect(types(result.events)).not.toContain("lifeLost");
      state = result.state;
    }
    expect(state.current).toEqual(first.current);
    expect(state.timerMs).toBeNull();
    expect(state.lives).toBe(first.lives);
    expect(state.status).toBe("playing");
  });

  it("MOVE_07_LaterPieces", () => {
    const first = step(ready(8), { type: "tap", ring: 0 });
    expect(eventOf(first.events, "placed")).toBeDefined();
    expect(first.state.timerMs).toBe(levelRow(1).timerMs);

    const second = step({ ...first.state, spawnAgeMs: TUNING.graceMs }, { type: "swipe" });
    expect(second.state.timerMs).toBe(levelRow(1).timerMs);

    const beforeUp = ready(8, {
      timerMs: 1000,
      placements: levelRow(2).fromPlacement - 1,
      level: 1,
    });
    const up = step(beforeUp, { type: "tap", ring: 0 });
    expect(eventOf(up.events, "levelUp")).toEqual({ type: "levelUp", level: 2 });
    expect(up.state.timerMs).toBe(levelRow(2).timerMs);
  });

  describe("MOVE_08_NextPiece", () => {
    const cases: { name: string; prepare: () => GameState; input: Input }[] = [
      {
        name: "placement",
        prepare: () => ready(9, { timerMs: 3000 }),
        input: { type: "tap", ring: 0 },
      },
      { name: "discard", prepare: () => ready(9, { timerMs: 3000 }), input: { type: "swipe" } },
      {
        name: "timeout",
        prepare: () => ready(9, { timerMs: 500 }),
        input: { type: "tick", ms: 600 },
      },
    ];
    it.each(cases)("$name", ({ prepare, input }) => {
      const { state, events } = step(prepare(), input);
      const spawned = eventOf(events, "spawned");
      expect(spawned).toBeDefined();
      expect(state.current).toEqual(spawned?.piece);
      expect(state.spawnAgeMs).toBe(0);
      expect(state.mistaps).toBe(0);
      expect(state.status).toBe("playing");
    });
  });

  it("MOVE_08_Grace", () => {
    const early = step(newGame(10), { type: "tick", ms: TUNING.graceMs - 1 }).state;
    for (const input of [{ type: "tap", ring: 0 }, { type: "swipe" }] as Input[]) {
      const snapshot = structuredClone(early);
      const result = step(early, input);
      expect(result.state).toEqual(snapshot);
      expect(result.events).toEqual([]);
    }

    const atGrace = step(early, { type: "tick", ms: 1 }).state;
    expect(atGrace.spawnAgeMs).toBe(TUNING.graceMs);
    expect(types(step(atGrace, { type: "tap", ring: 0 }).events)).toContain("placed");
    expect(types(step(atGrace, { type: "swipe" }).events)).toContain("discarded");
  });

  it("RULE_01", () => {
    expect(newGame(11).lives).toBe(TUNING.lives);
    expect(TUNING.lives).toBe(3);
    let clears = 0;
    let singleColourClears = 0;
    let giveUps = 0;
    for (const seed of [1, 2, 3, 4, 5]) {
      let state = newGame(seed);
      for (let i = 0; i < 3000 && state.status === "playing"; i++) {
        const waited = step(state, { type: "tick", ms: TUNING.graceMs });
        expect(waited.state.lives).toBeLessThanOrEqual(state.lives);
        state = waited.state;
        if (state.status !== "playing") break;
        const ring = chooseRing(state);
        const input: Input =
          ring === null || i % 10 === 9 ? { type: "swipe" } : { type: "tap", ring };
        const result = step(state, input);
        expect(result.state.lives).toBeLessThanOrEqual(state.lives);
        for (const e of result.events) {
          if (e.type === "ringCleared" && !e.byCleaner) {
            clears++;
            if (e.singleColour) singleColourClears++;
          }
          if (e.type === "gaveUp") giveUps++;
        }
        state = result.state;
      }
    }
    expect(clears).toBeGreaterThan(0);
    expect(singleColourClears).toBeGreaterThan(0);
    expect(giveUps).toBeGreaterThan(0);
  });

  it("RULE_02", () => {
    expect(newGame(12).discards).toBe(TUNING.discardsStart);
    expect(TUNING.discardsStart).toBe(3);
    const before = readyToClear(ready(12, { discards: TUNING.discardsMax }), 2, true);
    const { state, events } = step(before, { type: "tap", ring: 2 });
    expect(eventOf(events, "ringCleared")?.singleColour).toBe(true);
    expect(types(events)).not.toContain("discardReturned");
    expect(state.discards).toBe(TUNING.discardsMax);
  });

  describe("RULE_03", () => {
    it.each([
      { name: "single-colour ring", singleColour: true, returned: 1 },
      { name: "mixed ring", singleColour: false, returned: 0 },
    ])("$name", ({ singleColour, returned }) => {
      const before = readyToClear(ready(13), 3, singleColour);
      const { state, events } = step(before, { type: "tap", ring: 3 });
      expect(eventOf(events, "ringCleared")?.singleColour).toBe(singleColour);
      expect(types(events).includes("discardReturned")).toBe(returned === 1);
      expect(state.discards).toBe(before.discards + returned);
    });
  });

  describe("RULE_04", () => {
    const seg = (colour: Colour): Slot => ({ kind: "segment", colour });
    const joker: Slot = { kind: "joker" };
    it.each([
      {
        name: "one colour",
        ring: [seg(2), seg(2), seg(2), seg(2), seg(2), seg(2)],
        expected: true,
      },
      {
        name: "one colour with jokers",
        ring: [seg(1), joker, seg(1), seg(1), joker, seg(1)],
        expected: true,
      },
      { name: "jokers only", ring: [joker, joker, joker, joker, joker, joker], expected: true },
      {
        name: "two colours",
        ring: [seg(0), seg(1), seg(0), seg(0), seg(0), seg(0)],
        expected: false,
      },
      {
        name: "two colours with jokers",
        ring: [seg(3), joker, seg(4), joker, seg(3), seg(3)],
        expected: false,
      },
    ])("$name", ({ ring, expected }) => {
      expect(isSingleColour(ring)).toBe(expected);
    });
  });

  describe("RULE_05", () => {
    const base = (patch: Partial<GameState>) =>
      ready(14, { timerMs: 3000, combo: 3, longestCombo: 4, ...patch });
    const cases: {
      name: string;
      run: () => { combos: number[]; longest: number[] };
      combos: number[];
      longest: number[];
    }[] = [
      {
        name: "consecutive clearing placements count up and stop at the maximum",
        run: () => {
          let state = ready(14, { timerMs: 3000, combo: 0, longestCombo: 0 });
          const combos: number[] = [];
          const longest: number[] = [];
          for (let i = 0; i < TUNING.comboMax + 1; i++) {
            state = readyToClear({ ...state, spawnAgeMs: TUNING.graceMs }, 1, false);
            const result = step(state, { type: "tap", ring: 1 });
            expect(eventOf(result.events, "ringCleared")?.combo).toBe(result.state.combo);
            state = result.state;
            combos.push(state.combo);
            longest.push(state.longestCombo);
          }
          return { combos, longest };
        },
        combos: [1, 2, 3, 4, 5, 6, 6],
        longest: [1, 2, 3, 4, 5, 6, 6],
      },
      {
        name: "a non-clearing placement resets",
        run: () => {
          const { state } = step(base({ rings: EMPTY_RINGS }), { type: "tap", ring: 0 });
          return { combos: [state.combo], longest: [state.longestCombo] };
        },
        combos: [0],
        longest: [4],
      },
      {
        name: "a give-up resets",
        run: () => {
          const { state } = step(base({ discards: 0 }), { type: "swipe" });
          return { combos: [state.combo], longest: [state.longestCombo] };
        },
        combos: [0],
        longest: [4],
      },
      {
        name: "a timeout resets",
        run: () => {
          const { state } = step(base({ timerMs: 50 }), { type: "tick", ms: 100 });
          return { combos: [state.combo], longest: [state.longestCombo] };
        },
        combos: [0],
        longest: [4],
      },
      {
        name: "a discard leaves it",
        run: () => {
          const { state } = step(base({}), { type: "swipe" });
          return { combos: [state.combo], longest: [state.longestCombo] };
        },
        combos: [3],
        longest: [4],
      },
      {
        name: "a mis-tap leaves it",
        run: () => {
          const { state, events } = step(withTakenSlot(base({}), 2), { type: "tap", ring: 2 });
          expect(types(events)).toContain("mistap");
          return { combos: [state.combo], longest: [state.longestCombo] };
        },
        combos: [3],
        longest: [4],
      },
    ];
    it.each(cases)("$name", ({ run, combos, longest }) => {
      expect(TUNING.comboMax).toBe(6);
      const result = run();
      expect(result.combos).toEqual(combos);
      expect(result.longest).toEqual(longest);
    });
  });

  it("RULE_06", () => {
    const before = ready(15, { timerMs: 3000, lives: 1, discards: 0 });
    const { state, events } = step(before, { type: "swipe" });
    expect(state.status).toBe("over");
    expect(state.lives).toBe(0);
    expect(eventOf(events, "lifeLost")).toEqual({ type: "lifeLost", livesLeft: 0 });
    expect(types(events)).toContain("gameOver");
    expect(types(events)).not.toContain("spawned");

    for (const input of [
      { type: "tap", ring: 0 },
      { type: "swipe" },
      { type: "tick", ms: 10_000 },
    ] as Input[]) {
      const snapshot = structuredClone(state);
      const after = step(state, input);
      expect(after.state).toEqual(snapshot);
      expect(after.events).toEqual([]);
    }
  });

  it("LVL_01", () => {
    const last = TUNING.levels.at(-1)?.fromPlacement ?? 0;
    expect(TUNING.levels).toHaveLength(12);
    let state = ready(16, { timerMs: 3000 });
    const ups: number[] = [];
    for (let n = 1; n <= last + 40; n++) {
      state = { ...state, rings: EMPTY_RINGS, spawnAgeMs: TUNING.graceMs };
      if (state.current.kind !== "segment") {
        state = { ...state, current: { kind: "segment", position: 0, colour: 0 } };
      }
      const before = state.level;
      const result = step(state, { type: "tap", ring: 0 });
      state = result.state;
      expect(state.placements).toBe(n);
      expect(state.level).toBe(levelForPlacements(n));
      const levelUps = result.events.filter((e) => e.type === "levelUp");
      if (state.level > before) {
        expect(levelUps).toEqual([{ type: "levelUp", level: state.level }]);
        ups.push(state.level);
      } else {
        expect(levelUps).toEqual([]);
      }
    }
    expect(ups).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(state.level).toBe(12);
  });

  describe("LVL_02", () => {
    it.each(TUNING.levels.map((row, i) => ({ level: i + 1, row })))(
      "level $level",
      ({ level, row }) => {
        let state = ready(17, {
          level,
          placements: row.fromPlacement,
          timerMs: row.timerMs,
          colourBag: [],
          rings: EMPTY_RINGS,
        });
        const first = step(state, { type: "tap", ring: 0 });
        expect(eventOf(first.events, "placed")?.points).toBe(
          Math.round(TUNING.placementPoints * row.multiplier),
        );
        expect(first.state.level).toBe(level);
        expect(first.state.timerMs).toBe(row.timerMs);
        state = first.state;
        for (let i = 0; i < 6; i++) {
          if (state.current.kind === "segment") {
            expect(state.current.colour).toBeLessThan(row.colours);
          }
          state = { ...step(state, { type: "swipe" }).state, discards: 5 };
          state = { ...state, spawnAgeMs: TUNING.graceMs };
        }
      },
    );
  });

  describe("SCORE_01", () => {
    const up = levelRow(2).fromPlacement;
    it.each([
      { name: "level 1", level: 1, placements: 0, multiplier: levelRow(1).multiplier },
      { name: "level 2", level: 2, placements: up, multiplier: levelRow(2).multiplier },
      {
        name: "the placement that causes a level-up",
        level: 1,
        placements: up - 1,
        multiplier: levelRow(1).multiplier,
      },
    ])("$name", ({ level, placements, multiplier }) => {
      const before = ready(18, { level, placements, timerMs: 3000, rings: EMPTY_RINGS });
      const { state, events } = step(before, { type: "tap", ring: 0 });
      const expected = Math.round(TUNING.placementPoints * multiplier);
      expect(eventOf(events, "placed")?.points).toBe(expected);
      expect(state.score).toBe(before.score + expected);
    });
  });

  describe("SCORE_02", () => {
    it.each([
      { name: "mixed combo 1", level: 1, comboBefore: 0, singleColour: false },
      { name: "single-colour combo 1", level: 1, comboBefore: 0, singleColour: true },
      { name: "mixed combo 3", level: 1, comboBefore: 2, singleColour: false },
      { name: "single-colour at level 2 combo 6", level: 2, comboBefore: 5, singleColour: true },
    ])("$name", ({ level, comboBefore, singleColour }) => {
      const row = levelRow(level);
      const before = readyToClear(
        ready(19, {
          level,
          placements: row.fromPlacement,
          timerMs: 3000,
          combo: comboBefore,
          longestCombo: comboBefore,
        }),
        5,
        singleColour,
      );
      const { state, events } = step(before, { type: "tap", ring: 5 });
      const combo = Math.min(comboBefore + 1, TUNING.comboMax);
      const clearPoints = Math.round(
        TUNING.clearPoints *
          row.multiplier *
          (singleColour ? TUNING.singleColourFactor : 1) *
          combo,
      );
      const placePoints = Math.round(TUNING.placementPoints * row.multiplier);
      const cleared = eventOf(events, "ringCleared");
      expect(cleared?.combo).toBe(combo);
      expect(cleared?.points).toBe(clearPoints);
      expect(state.score).toBe(before.score + placePoints + clearPoints);
    });
  });

  describe("BONUS_02_Landing", () => {
    const placements = TUNING.bonusFromPlacement;
    const level = levelForPlacements(placements);
    it.each([
      { name: "empty ring", taken: [] as number[] },
      { name: "slot 0 taken", taken: [0] },
      { name: "slots 0 to 2 taken", taken: [0, 1, 2] },
      { name: "gaps at 0, 2, 4", taken: [1, 3, 5] },
      { name: "slots 0, 2, 3 taken", taken: [0, 2, 3] },
      { name: "four taken, gaps at 1 and 4", taken: [0, 2, 3, 5] },
      { name: "five taken, gap at 0", taken: [1, 2, 3, 4, 5] },
      { name: "five taken, gap at 5", taken: [0, 1, 2, 3, 4] },
    ])("$name", ({ taken }) => {
      const slots: Slot[] = [0, 1, 2, 3, 4, 5].map((p) =>
        taken.includes(p) ? { kind: "segment", colour: (p % 2) as Colour } : null,
      );
      const before = withRing(
        ready(20, { current: { kind: "joker" }, placements, level, timerMs: 3000 }),
        2,
        slots,
      );
      const expected = slots.indexOf(null) as Position;
      const { state, events } = step(before, { type: "tap", ring: 2 });
      expect(eventOf(events, "placed")).toEqual({
        type: "placed",
        ring: 2,
        position: expected,
        points: Math.round(TUNING.placementPoints * levelRow(level).multiplier),
      });
      expect(types(events)).not.toContain("mistap");
      expect(state.placements).toBe(placements + 1);
      if (taken.length < 5) {
        const after = [...slots];
        after[expected] = { kind: "joker" };
        expect(state.rings[2]).toEqual(after);
      }
    });
  });

  it("BONUS_02_AnyColour", () => {
    const placements = TUNING.bonusFromPlacement;
    const level = levelForPlacements(placements);
    const row = levelRow(level);
    const slots: Slot[] = [0, 1, 2, 3, 4, 5].map((p) =>
      p === 3 ? null : { kind: "segment", colour: 1 },
    );
    const before = withRing(
      ready(21, {
        current: { kind: "joker" },
        placements,
        level,
        timerMs: 3000,
        combo: 0,
        discards: 2,
      }),
      4,
      slots,
    );
    const { state, events } = step(before, { type: "tap", ring: 4 });
    const placePoints = Math.round(TUNING.placementPoints * row.multiplier);
    const clearPoints = Math.round(TUNING.clearPoints * row.multiplier * TUNING.singleColourFactor);
    const cleared = eventOf(events, "ringCleared");
    expect(cleared?.ring).toBe(4);
    expect(cleared?.singleColour).toBe(true);
    expect(cleared?.byCleaner).toBe(false);
    expect(cleared?.points).toBe(clearPoints);
    expect(types(events)).toContain("discardReturned");
    expect(state.discards).toBe(3);
    expect(state.singleColourRings).toBe(before.singleColourRings + 1);
    expect(state.score).toBe(before.score + placePoints + clearPoints);
    expect(state.rings[4]).toEqual([null, null, null, null, null, null]);
  });

  describe("BONUS_03", () => {
    const placements = TUNING.bonusFromPlacement;
    const level = levelForPlacements(placements);
    const seg = (colour: Colour): Slot => ({ kind: "segment", colour });
    it.each([
      {
        name: "partly filled",
        slots: [seg(0), null, { kind: "joker" }, null, seg(1), null] as Slot[],
      },
      { name: "nearly full", slots: [seg(0), seg(1), seg(0), null, seg(1), seg(0)] as Slot[] },
      { name: "empty", slots: [null, null, null, null, null, null] as Slot[] },
    ])("$name", ({ slots }) => {
      let before = ready(22, { current: { kind: "cleaner" }, placements, level, timerMs: 3000 });
      before = withRing(before, 0, [seg(1), seg(1), null, null, null, null]);
      before = withRing(before, 5, [null, null, null, seg(0), null, { kind: "joker" }]);
      before = withRing(before, 3, slots);
      const { state, events } = step(before, { type: "tap", ring: 3 });
      expect(state.rings[3]).toEqual([null, null, null, null, null, null]);
      for (const ring of RINGS) {
        if (ring !== 3) expect(state.rings[ring]).toEqual(before.rings[ring]);
      }
      expect(eventOf(events, "cleaned")).toEqual({ type: "cleaned", ring: 3 });
      expect(state.placements).toBe(placements + 1);
    });
  });

  describe("SCORE_03", () => {
    const placements = TUNING.bonusFromPlacement;
    const level = levelForPlacements(placements);
    const nextUp = levelRow(level + 1).fromPlacement;
    const segments = (colours: number[]): Slot[] => [
      ...colours.map((c): Slot => ({ kind: "segment", colour: c as Colour })),
      null,
    ];
    it.each([
      { name: "mixed ring", slots: segments([0, 1, 0, 1, 1]), combo: 2, placements, level },
      {
        name: "single-colour ring of five",
        slots: segments([1, 1, 1, 1, 1]),
        combo: 2,
        placements,
        level,
      },
      {
        name: "combo at the maximum",
        slots: segments([0, 1, 0, 1, 1]),
        combo: TUNING.comboMax,
        placements,
        level,
      },
      {
        name: "the placement that causes a level-up",
        slots: segments([0, 1, 0, 1, 1]),
        combo: 2,
        placements: nextUp - 1,
        level,
      },
      {
        name: "empty ring",
        slots: [null, null, null, null, null, null] as Slot[],
        combo: 2,
        placements,
        level,
      },
    ])(
      "$name",
      ({ slots, combo: comboBefore, placements: placementsBefore, level: levelBefore }) => {
        const before = withRing(
          ready(23, {
            current: { kind: "cleaner" },
            placements: placementsBefore,
            level: levelBefore,
            timerMs: 3000,
            score: 500,
            discards: 2,
            combo: comboBefore,
            longestCombo: comboBefore,
            singleColourRings: 1,
          }),
          1,
          slots,
        );
        const { state, events } = step(before, { type: "tap", ring: 1 });
        expect(state.discards).toBe(2);
        expect(state.singleColourRings).toBe(1);
        expect(types(events)).not.toContain("discardReturned");
        expect(types(events)).not.toContain("placed");
        if (slots.every((s) => s === null)) {
          expect(types(events)).not.toContain("ringCleared");
          expect(state.score).toBe(500);
          expect(state.combo).toBe(comboBefore);
          return;
        }
        const combo = Math.min(comboBefore + 1, TUNING.comboMax);
        const points = Math.round(TUNING.clearPoints * levelRow(levelBefore).multiplier * combo);
        expect(eventOf(events, "ringCleared")).toEqual({
          type: "ringCleared",
          ring: 1,
          singleColour: false,
          byCleaner: true,
          combo,
          points,
        });
        expect(state.score).toBe(500 + points);
        expect(state.combo).toBe(combo);
        expect(state.longestCombo).toBe(combo);
      },
    );
  });

  it("SAVE_01", () => {
    let playing = ready(31);
    playing = step(playing, { type: "tap", ring: chooseRing(playing) ?? 0 }).state;
    playing = step(playing, { type: "tick", ms: 700 }).state;
    playing = { ...playing, mistaps: 2 };
    expect(playing.status).toBe("playing");
    expect(playing.timerMs).not.toBeNull();

    const pausedResult = step(structuredClone(playing), { type: "pause" });
    expect(pausedResult.events).toEqual([{ type: "paused" }]);
    expect(pausedResult.state).toEqual({ ...playing, status: "paused" });
    const paused = pausedResult.state;

    const ignored: Input[] = [
      { type: "tick", ms: 1000 },
      ...RINGS.map((ring): Input => ({ type: "tap", ring })),
      { type: "swipe" },
    ];
    for (const input of ignored) {
      const snapshot = structuredClone(paused);
      const result = step(paused, input);
      expect(result.state, JSON.stringify(input)).toEqual(snapshot);
      expect(result.events, JSON.stringify(input)).toEqual([]);
    }

    const resumed = step(paused, { type: "resume" });
    expect(resumed.events).toEqual([{ type: "resumed" }]);
    expect(resumed.state).toEqual(playing);
    expect(resumed.state.timerMs).toBe(playing.timerMs);
    expect(resumed.state.spawnAgeMs).toBe(playing.spawnAgeMs);
    expect(resumed.state.mistaps).toBe(2);

    const unchanged: { state: GameState; input: Input }[] = [
      { state: { ...playing, status: "over" }, input: { type: "pause" } },
      { state: { ...playing, status: "over" }, input: { type: "resume" } },
      { state: paused, input: { type: "pause" } },
      { state: playing, input: { type: "resume" } },
    ];
    for (const { state, input } of unchanged) {
      const snapshot = structuredClone(state);
      const result = step(state, input);
      expect(result.state, `${state.status} + ${input.type}`).toEqual(snapshot);
      expect(result.events, `${state.status} + ${input.type}`).toEqual([]);
    }
  });
});
