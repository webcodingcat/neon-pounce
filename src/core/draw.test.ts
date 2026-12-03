import { describe, expect, it } from "vitest";
import { type DrawInput, type DrawResult, drawPiece } from "./draw.ts";
import { type Colour, createRng, type Piece, type Position, type Slot, TUNING } from "./index.ts";

const POSITIONS: Position[] = [0, 1, 2, 3, 4, 5];

// Six rings; slot p of ring r is taken when r >= free[p], so free[p] rings have slot p free.
function ringsWithFree(free: number[]): Slot[][] {
  return [0, 1, 2, 3, 4, 5].map((r) =>
    POSITIONS.map((p): Slot => (r >= (free[p] ?? 6) ? { kind: "segment", colour: 0 } : null)),
  );
}

const EMPTY_RINGS = ringsWithFree([6, 6, 6, 6, 6, 6]);

function input(seed: number, patch: Partial<DrawInput> = {}): DrawInput {
  return {
    rng: createRng(seed).state(),
    rings: EMPTY_RINGS,
    placements: 0,
    positionBag: [],
    colourBag: [],
    lastWasBonus: false,
    ...patch,
  };
}

// The input of the next spawn after `result`, with the rings and placements of `before`.
function next(before: DrawInput, result: DrawResult): DrawInput {
  return {
    ...before,
    rng: result.rng,
    positionBag: result.positionBag,
    colourBag: result.colourBag,
    lastWasBonus: result.lastWasBonus,
  };
}

function segmentOf(piece: Piece): { position: Position; colour: Colour } {
  if (piece.kind !== "segment") throw new Error(`expected a segment, got ${piece.kind}`);
  return piece;
}

function countOf<T>(values: T[], value: T): number {
  return values.filter((v) => v === value).length;
}

// Four standard deviations of a share with probability p over n trials.
function tolerance(p: number, n: number): number {
  return 4 * Math.sqrt((p * (1 - p)) / n);
}

describe("Generator", () => {
  it("GEN_01_Bag", () => {
    const size = POSITIONS.length * TUNING.positionCopies;
    for (const seed of [1, 2, 3, 42, 1234567]) {
      let state = input(seed);
      const drawn: Position[] = [];
      for (let i = 0; i < size; i++) {
        const result = drawPiece(state, 2, false);
        drawn.push(segmentOf(result.piece).position);
        expect(result.positionBag).toHaveLength(size - i - 1);
        state = next(state, result);
      }
      for (const p of POSITIONS) expect(countOf(drawn, p)).toBe(TUNING.positionCopies);
      const refilled = drawPiece(state, 2, false);
      expect(refilled.piece.kind).toBe("segment");
      expect(refilled.positionBag).toHaveLength(size - 1);
    }
  });

  describe("GEN_01_Weight", () => {
    const p: Position = 0;
    const q: Position = 1;
    const seeds = 2000;
    it.each([
      { freeP: 6, freeQ: 0 },
      { freeP: 3, freeQ: 1 },
      { freeP: 2, freeQ: 2 },
    ])("free $freeP/$freeQ", ({ freeP, freeQ }) => {
      const rings = ringsWithFree([freeP, freeQ, 6, 6, 6, 6]);
      const w = TUNING.positionFreeWeight;
      const weightP = 1 + w * freeP;
      const weightQ = 1 + w * freeQ;
      const expected = weightP / (weightP + weightQ);
      let hitsP = 0;
      for (let seed = 1; seed <= seeds; seed++) {
        const result = drawPiece(
          input(seed, {
            rings,
            placements: TUNING.forgivingPlacements,
            positionBag: [p, q],
            lastWasBonus: true,
          }),
          2,
          false,
        );
        const { position } = segmentOf(result.piece);
        expect([p, q]).toContain(position);
        if (position === p) hitsP++;
      }
      expect(Math.abs(hitsP / seeds - expected)).toBeLessThanOrEqual(tolerance(expected, seeds));
    });
  });

  it("GEN_02", () => {
    const blocked: Position = 3;
    const free = [6, 6, 6, 6, 6, 6];
    free[blocked] = 0;
    const rings = ringsWithFree(free);
    const fullBag = POSITIONS.flatMap((p) => Array<Position>(TUNING.positionCopies).fill(p));
    for (const placements of [0, TUNING.forgivingPlacements - 1]) {
      for (const positionBag of [fullBag, [blocked]]) {
        for (let seed = 1; seed <= 500; seed++) {
          const result = drawPiece(
            input(seed, { rings, placements, positionBag, lastWasBonus: true }),
            2,
            false,
          );
          expect(segmentOf(result.piece).position).not.toBe(blocked);
        }
      }
    }
    for (let seed = 1; seed <= 500; seed++) {
      const result = drawPiece(
        input(seed, {
          rings,
          placements: TUNING.forgivingPlacements,
          positionBag: [blocked],
          lastWasBonus: true,
        }),
        2,
        false,
      );
      expect(segmentOf(result.piece).position).toBe(blocked);
    }
  });

  describe("GEN_03_Bag", () => {
    it.each([2, 3, 4, 5, 6])("k = %i", (k) => {
      for (const seed of [1, 2, 3, 42, 1234567]) {
        let state = input(seed);
        const drawn: Colour[] = [];
        for (let i = 0; i < TUNING.colourCopies * k; i++) {
          const result = drawPiece(state, k, false);
          drawn.push(segmentOf(result.piece).colour);
          state = next(state, result);
        }
        for (let c = 0; c < k; c++) expect(countOf(drawn, c as Colour)).toBe(TUNING.colourCopies);
      }
    });
  });

  it("GEN_03_LevelChange", () => {
    const k = 2;
    for (const seed of [1, 2, 3, 42, 1234567]) {
      let state = input(seed, { colourBag: [2, 2, 1] });
      const drawn: Colour[] = [];
      for (let i = 0; i < TUNING.colourCopies * k; i++) {
        const result = drawPiece(state, k, i === 0);
        drawn.push(segmentOf(result.piece).colour);
        if (i === 0) expect(result.colourBag).toHaveLength(TUNING.colourCopies * k - 1);
        state = next(state, result);
      }
      for (let c = 0; c < k; c++) expect(countOf(drawn, c as Colour)).toBe(TUNING.colourCopies);
    }
  });

  describe("BONUS_01", () => {
    const from = TUNING.bonusFromPlacement;
    const seeds = 20000;
    it.each([
      { name: "placement 0", placements: 0, lastWasBonus: false, joker: 0, cleaner: 0 },
      { name: "just before", placements: from - 1, lastWasBonus: false, joker: 0, cleaner: 0 },
      { name: "after a bonus piece", placements: from, lastWasBonus: true, joker: 0, cleaner: 0 },
      {
        name: "from the bonus placement",
        placements: from,
        lastWasBonus: false,
        joker: TUNING.jokerChance,
        cleaner: TUNING.cleanerChance,
      },
      {
        name: "later",
        placements: from + 100,
        lastWasBonus: false,
        joker: TUNING.jokerChance,
        cleaner: TUNING.cleanerChance,
      },
    ])("$name", ({ placements, lastWasBonus, joker, cleaner }) => {
      let jokers = 0;
      let cleaners = 0;
      for (let seed = 1; seed <= seeds; seed++) {
        const before = input(seed, { placements, lastWasBonus });
        const result = drawPiece(before, 2, false);
        if (result.piece.kind === "segment") continue;
        if (result.piece.kind === "joker") jokers++;
        else cleaners++;
        expect(result.lastWasBonus).toBe(true);
        expect(drawPiece(next(before, result), 2, false).piece.kind).toBe("segment");
      }
      expect(Math.abs(jokers / seeds - joker)).toBeLessThanOrEqual(tolerance(joker, seeds));
      expect(Math.abs(cleaners / seeds - cleaner)).toBeLessThanOrEqual(tolerance(cleaner, seeds));
    });
  });
});
