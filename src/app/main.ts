// Entry point of the browser app: owns the single GameState and redraws on change.
import "./style.css";
import { type GameState, type Input, newGame, step } from "../core/index.ts";
import { attachInput } from "./input.ts";
import { computeLayout, type Layout } from "./layout.ts";
import { drawBoard, resizeCanvas } from "./render/board.ts";

function randomSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
}

const container = document.getElementById("board");
const canvas = document.getElementById("board-canvas");
if (!(container instanceof HTMLElement) || !(canvas instanceof HTMLCanvasElement)) {
  throw new Error("board elements missing");
}
const board: HTMLElement = container;
const boardCanvas: HTMLCanvasElement = canvas;

let state: GameState = newGame(randomSeed());
let layout: Layout | null = null;

function redraw(): void {
  if (layout) drawBoard(boardCanvas, layout, state);
}

function handle(input: Input): void {
  // Temporary end of phase 01: a tap after a blockade starts a new game; phase 02 replaces it.
  if (state.status === "over") {
    if (input.type === "tap") state = newGame(randomSeed());
  } else {
    state = step(state, input).state;
  }
  redraw();
}

new ResizeObserver(() => {
  const width = board.clientWidth;
  const height = board.clientHeight;
  resizeCanvas(boardCanvas, width, height);
  layout = computeLayout(width, height);
  redraw();
}).observe(board);

attachInput(boardCanvas, () => layout, handle);
