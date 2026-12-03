// Piece generator (SPEC.md "Game rules in numbers"): bonus roll, then a
// weighted draw from the position bag, then a draw from the colour bag.
import { type RngState, rngFromState } from "./rng.ts";
import { TUNING, type Tuning } from "./tuning.ts";
import type { Colour, GameState, Piece, Position } from "./types.ts";

const POSITIONS: Position[] = [0, 1, 2, 3, 4, 5];

export type DrawInput = Pick<
  GameState,
  "rng" | "rings" | "placements" | "positionBag" | "colourBag" | "lastWasBonus"
>;

export interface DrawResult {
  piece: Piece;
  rng: RngState;
  positionBag: Position[];
  colourBag: Colour[];
  /** True when `piece` is a joker or cleaner. */
  lastWasBonus: boolean;
}

/** Number of rings whose slot `position` is free. */
function freeAt(rings: DrawInput["rings"], position: Position): number {
  return rings.filter((slots) => slots[position] === null).length;
}

function copiesOf<T>(values: T[], copies: number): T[] {
  return Array.from({ length: copies }, () => values).flat();
}

/**
 * One spawn. `colours` is the colour count of the level at spawn;
 * `refillColours` is true when it differs from the one of the previous spawn.
 */
export function drawPiece(
  input: DrawInput,
  colours: number,
  refillColours: boolean,
  tuning: Tuning = TUNING,
): DrawResult {
  const rng = rngFromState(input.rng);
  const fullColourBag = (): Colour[] =>
    copiesOf(
      Array.from({ length: colours }, (_, c) => c as Colour),
      tuning.colourCopies,
    );
  // A change of the colour count refills the colour bag, also on a bonus spawn.
  let colourBag = refillColours ? fullColourBag() : input.colourBag;

  if (!input.lastWasBonus && input.placements >= tuning.bonusFromPlacement) {
    const roll = rng.next();
    let bonus: Piece | null = null;
    if (roll < tuning.jokerChance) bonus = { kind: "joker" };
    else if (roll < tuning.jokerChance + tuning.cleanerChance) bonus = { kind: "cleaner" };
    if (bonus) {
      return {
        piece: bonus,
        rng: rng.state(),
        positionBag: input.positionBag,
        colourBag,
        lastWasBonus: true,
      };
    }
  }

  // Position: weighted by free rings; weight 0 for a blocked position in the forgiving start.
  const forgiving = input.placements < tuning.forgivingPlacements;
  const weightOf = (p: Position): number => {
    const free = freeAt(input.rings, p);
    return forgiving && free === 0 ? 0 : 1 + tuning.positionFreeWeight * free;
  };
  let positionBag = input.positionBag;
  let weights = positionBag.map(weightOf);
  let total = weights.reduce((sum, w) => sum + w, 0);
  if (total <= 0) {
    positionBag = copiesOf(POSITIONS, tuning.positionCopies);
    weights = positionBag.map(weightOf);
    total = weights.reduce((sum, w) => sum + w, 0);
  }
  let rest = rng.next() * total;
  let index = weights.findLastIndex((w) => w > 0);
  for (let i = 0; i < weights.length; i++) {
    const w = weights[i] ?? 0;
    if (w > 0 && rest < w) {
      index = i;
      break;
    }
    rest -= w;
  }
  const position = positionBag[index] as Position;
  positionBag = positionBag.filter((_, i) => i !== index);

  // Colour: uniform from the bag, refilled when empty.
  if (colourBag.length === 0) colourBag = fullColourBag();
  const colourIndex = rng.int(colourBag.length);
  const colour = colourBag[colourIndex] as Colour;
  colourBag = colourBag.filter((_, i) => i !== colourIndex);

  return {
    piece: { kind: "segment", position, colour },
    rng: rng.state(),
    positionBag,
    colourBag,
    lastWasBonus: false,
  };
}
