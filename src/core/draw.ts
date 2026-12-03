// Piece generator of phase 01: a uniform draw of position and colour.
// Phase 03 replaces it with the position and colour bags and bonus pieces
// of SPEC.md "Game rules in numbers".
import type { Rng } from "./rng.ts";
import type { Colour, Piece, Position } from "./types.ts";

const POSITIONS = 6;

export function drawPiece(rng: Rng, colours: number): Piece {
  const position = rng.int(POSITIONS) as Position;
  const colour = rng.int(colours) as Colour;
  return { kind: "segment", position, colour };
}
