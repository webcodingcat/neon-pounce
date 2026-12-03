// Entry point of the browser app: owns the single GameState, the frame loop and the screens.
import "./style.css";
import { type GameState, type Input, newGame, step } from "../core/index.ts";
import { attachInput, type Swipe } from "./input.ts";
import { computeLayout, type Layout } from "./layout.ts";
import { createAnimations } from "./render/animations.ts";
import { drawBoard, resizeCanvas } from "./render/board.ts";
import { showGameOver } from "./screens/gameover.ts";
import { type Hud, mountHud } from "./screens/hud.ts";
import { showStart } from "./screens/start.ts";
import { loadBest, saveBest } from "./storage.ts";

/** Longest frame delta fed to the core; a longer gap (background tab, stall) is clamped. */
const MAX_FRAME_MS = 100;

function randomSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
}

function byId(id: string): HTMLElement {
  const node = document.getElementById(id);
  if (!node) throw new Error(`#${id} missing`);
  return node;
}

const board = byId("board");
const hudRoot = byId("hud");
const overlayRoot = byId("overlay");
const canvas = byId("board-canvas");
if (!(canvas instanceof HTMLCanvasElement)) throw new Error("#board-canvas is no canvas");
const boardCanvas: HTMLCanvasElement = canvas;

/** The running or last game; null until the first "Play". */
let state: GameState | null = null;
let hud: Hud | null = null;
let layout: Layout | null = null;
/** Timestamp of the previous frame; null makes the next frame a baseline only. */
let lastTs: number | null = null;
let removeScreen: (() => void) | null = null;
const anims = createAnimations();
/** True while the last frame drawn outside play still showed an animation. */
let animating = false;

function redraw(now: number = performance.now()): void {
  if (layout && state) drawBoard(boardCanvas, layout, state, anims, now);
}

function setScreen(remove: (() => void) | null): void {
  removeScreen?.();
  removeScreen = remove;
}

function toStart(): void {
  hudRoot.replaceChildren();
  hud = null;
  setScreen(showStart(overlayRoot, loadBest(), startGame));
}

function startGame(): void {
  setScreen(null);
  state = newGame(randomSeed());
  lastTs = null;
  anims.clear();
  hud = mountHud(hudRoot);
  hud.update(state);
  redraw();
}

function finishGame(s: GameState): void {
  const stored = loadBest();
  const newBest = s.score > stored;
  if (newBest) saveBest(s.score);
  setScreen(
    showGameOver(
      overlayRoot,
      {
        score: s.score,
        best: newBest ? s.score : stored,
        newBest,
        level: s.level,
        singleColourRings: s.singleColourRings,
        longestCombo: s.longestCombo,
      },
      startGame,
      toStart,
    ),
  );
}

function apply(input: Input, now: number, swipe?: Swipe): void {
  if (state?.status !== "playing") return;
  const before = state;
  const result = step(state, input);
  state = result.state;
  if (result.events.length > 0) anims.push(result.events, before, now, swipe);
  if (result.events.length > 0) hud?.update(state);
  if (result.events.some((e) => e.type === "gameOver")) finishGame(state);
}

function frame(ts: number): void {
  requestAnimationFrame(frame);
  if (state?.status !== "playing") {
    lastTs = null;
    // Finish running animations (a game over), then draw one last frame without them.
    if (animating || anims.active(ts)) redraw(ts);
    animating = anims.active(ts);
    return;
  }
  if (lastTs !== null) apply({ type: "tick", ms: Math.min(ts - lastTs, MAX_FRAME_MS) }, ts);
  lastTs = ts;
  redraw(ts);
}

new ResizeObserver(() => {
  const width = board.clientWidth;
  const height = board.clientHeight;
  resizeCanvas(boardCanvas, width, height);
  layout = computeLayout(width, height);
  redraw();
}).observe(board);

attachInput(
  boardCanvas,
  () => layout,
  (input, swipe) => {
    const now = performance.now();
    apply(input, now, swipe);
    redraw(now);
  },
);

toStart();
requestAnimationFrame(frame);
