// Shared harness of the game e2e tests: fixed seed, paused fake clock, a
// mirror of the game computed with the rules core (E6), frame steps below the
// app's 100 ms delta cap (E7), taps and swipes by touch or mouse (E8) and a
// planner that searches the mirror for moves reaching a target. Page
// lifecycle (E10): background by overriding `document.visibilityState`, a
// discarded tab by lifecycle blockers in the init script, close and reopen.
import { expect, type Page, type TestInfo } from "@playwright/test";
import { computeLayout, type Layout, ringCentre } from "../src/app/layout.ts";
import {
  type GameEvent,
  type GameState,
  type Input,
  newGame,
  type RingIndex,
  step,
  TUNING,
} from "../src/core/index.ts";

/** The seed the app draws after `crypto.getRandomValues = a => a.fill(42)`. */
export const SEED = new Uint32Array(1).fill(42)[0] ?? 0;
/** Virtual time of one frame; below the app's 100 ms delta cap. */
export const FRAME_MS = 50;
const CLOCK_START_MS = 1_000_000;
const RINGS: RingIndex[] = [0, 1, 2, 3, 4, 5];
/** localStorage key of the running game (ARCHITECTURE "Save format"). */
export const SAVE_KEY = "neon-pounce:save";

export interface OpenOptions {
  /** Adds the lifecycle blockers that `discardAndReopen` needs (E10). */
  discardable?: boolean;
}

/** Overrides the page's visibility and dispatches `visibilitychange` (E10). */
export async function setHidden(page: Page, hidden: boolean): Promise<void> {
  await page.evaluate((h) => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => (h ? "hidden" : "visible"),
    });
    Object.defineProperty(document, "hidden", { configurable: true, get: () => h });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
}

/** The parsed running-game save of the page, or null. */
export async function readSave(page: Page): Promise<GameState | null> {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as GameState);
  }, SAVE_KEY);
}

/** Waits until a service worker controls the page. */
export async function waitForServiceWorker(page: Page): Promise<void> {
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker?.controller != null), {
      timeout: 10_000,
    })
    .toBe(true);
}

/** Init scripts and paused-clock install every page of a game gets (E10: also a reopened page). */
async function preparePage(page: Page, discardable: boolean): Promise<void> {
  await page.addInitScript(() => {
    crypto.getRandomValues = (<T extends ArrayBufferView | null>(a: T): T => {
      (a as unknown as Uint32Array).fill(42);
      return a;
    }) as typeof crypto.getRandomValues;
  });
  if (discardable) {
    // Capture listeners registered before the app's: once the flag is set, the
    // closing page fires none of its lifecycle events to the app. Must be an
    // init script; added later through evaluate they fail in Chromium (E10).
    await page.addInitScript(() => {
      for (const type of ["pagehide", "visibilitychange", "beforeunload", "unload"]) {
        window.addEventListener(
          type,
          (e) => {
            if ((window as unknown as { __discarding?: boolean }).__discarding) {
              e.stopImmediatePropagation();
            }
          },
          true,
        );
      }
    });
  }
  await page.clock.install({ time: CLOCK_START_MS });
}

export type Move = { type: "tap"; ring: RingIndex } | { type: "swipe" };

/** Frame deltas needed before a tap or swipe so the input grace has passed. */
export function graceFrames(state: GameState): number[] {
  const missing = TUNING.graceMs - state.spawnAgeMs;
  const frames = missing > 0 ? Math.ceil(missing / FRAME_MS) : 0;
  return Array.from({ length: frames }, () => FRAME_MS);
}

/** Applies the grace frames and the move to a state, as the harness plays it. */
export function simulate(state: GameState, move: Move): { state: GameState; events: GameEvent[] } {
  let s = state;
  for (const ms of graceFrames(s)) s = step(s, { type: "tick", ms }).state;
  return step(s, move);
}

export function pieceFits(state: GameState, ring: RingIndex): boolean {
  const piece = state.current;
  const slots = state.rings[ring] ?? [];
  if (piece.kind === "segment") return slots[piece.position] === null;
  if (piece.kind === "joker") return slots.some((slot) => slot === null);
  return slots.some((slot) => slot !== null);
}

export interface PlanNode {
  state: GameState;
  moves: Move[];
  /** Consecutive placements that cleared a ring (discards keep the count). */
  clearRun: number;
}

export interface PlanOptions {
  maxMoves?: number;
  beamWidth?: number;
  swipes?: boolean;
}

function heuristic(node: PlanNode): number {
  const s = node.state;
  let fill = 0;
  for (const ring of s.rings) {
    const filled = ring.filter((slot) => slot !== null).length;
    fill += filled * filled;
  }
  // A position taken in many rings drifts towards a blockade.
  let crowding = 0;
  for (let position = 0; position < 6; position++) {
    const taken = s.rings.filter((ring) => ring[position] !== null).length;
    crowding += taken * taken;
  }
  return (
    node.clearRun * 10_000 + s.lives * 1_000 + s.discards * 20 + s.placements * 5 + fill - crowding
  );
}

/**
 * Beam search over taps on fitting rings and, if allowed, swipes with stock.
 * Moves that lose a life are never taken. Returns the moves to the goal.
 */
export function plan(
  start: GameState,
  goal: (node: PlanNode) => boolean,
  { maxMoves = 80, beamWidth = 200, swipes = true }: PlanOptions = {},
): Move[] {
  let beam: PlanNode[] = [{ state: start, moves: [], clearRun: 0 }];
  for (let depth = 0; depth < maxMoves && beam.length > 0; depth++) {
    const seen = new Set<string>();
    const next: PlanNode[] = [];
    for (const node of beam) {
      if (node.state.status !== "playing") continue;
      const moves: Move[] = RINGS.filter((ring) => pieceFits(node.state, ring)).map((ring) => ({
        type: "tap" as const,
        ring,
      }));
      if (swipes && node.state.discards > 0) moves.push({ type: "swipe" });
      for (const move of moves) {
        const { state, events } = simulate(node.state, move);
        if (
          events.length === 0 ||
          events.some((e) => e.type === "lifeLost" || e.type === "mistap")
        ) {
          continue;
        }
        const key = JSON.stringify([state.rings, state.current, state.rng, state.discards]);
        if (seen.has(key)) continue;
        seen.add(key);
        const placed = events.some((e) => e.type === "placed" || e.type === "cleaned");
        const cleared = events.some((e) => e.type === "ringCleared");
        const clearRun = placed ? (cleared ? node.clearRun + 1 : 0) : node.clearRun;
        const child = { state, moves: [...node.moves, move], clearRun };
        if (goal(child)) return child.moves;
        next.push(child);
      }
    }
    next.sort((a, b) => heuristic(b) - heuristic(a));
    beam = next.slice(0, beamWidth);
  }
  throw new Error("planner found no moves reaching the goal");
}

/** The first ring the current piece fits. */
export function fittingRing(state: GameState): RingIndex {
  const ring = RINGS.find((r) => pieceFits(state, r));
  if (ring === undefined) throw new Error("no ring fits the current piece");
  return ring;
}

export const twoConsecutiveClears = (node: PlanNode): boolean => node.clearRun >= 2;

/** One game in the page and its mirror. */
export class Game {
  state: GameState = newGame(SEED);
  /** Events of every input fed to the mirror since the last new game. */
  events: GameEvent[] = [];
  private layout: Layout | null = null;
  private box: { x: number; y: number } = { x: 0, y: 0 };

  /** Replaced by `discardAndReopen`. */
  page: Page;
  private readonly touch: boolean;
  private readonly discardable: boolean;

  private constructor(page: Page, touch: boolean, discardable: boolean) {
    this.page = page;
    this.touch = touch;
    this.discardable = discardable;
  }

  /** Opens the app with the fixed seed and the clock paused; shows the start screen. */
  static async open(page: Page, testInfo: TestInfo, options: OpenOptions = {}): Promise<Game> {
    const discardable = options.discardable === true;
    await preparePage(page, discardable);
    const game = new Game(page, testInfo.project.use.hasTouch === true, discardable);
    await page.goto("./");
    await game.pauseClock();
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible({
      timeout: 5_000,
    });
    return game;
  }

  /** The heading of the pause view. */
  pausedHeading() {
    return this.page.getByRole("heading", { name: "Paused" });
  }

  /** A game was started and is not over: leaving the page pauses it. */
  private running(): boolean {
    return this.layout !== null && this.state.status !== "over";
  }

  /**
   * Reloads the page and pauses the clock again. A running game comes back in
   * the pause view (the mirror steps `pause`), else the start screen shows.
   */
  async reload(): Promise<void> {
    const running = this.running();
    await this.page.reload();
    await this.pauseClock();
    if (running) await this.restored();
    else await expect(this.page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  }

  /** The mirror after a restore: paused; one frame as the loop's baseline (ignored while paused). */
  private async restored(): Promise<void> {
    this.feed({ type: "pause" });
    await expect(this.pausedHeading()).toBeVisible({ timeout: 5_000 });
    await this.page.clock.fastForward(FRAME_MS);
  }

  /** Sends the page to the background (E10 override); a running game pauses. */
  async hide(): Promise<void> {
    const running = this.running();
    await setHidden(this.page, true);
    if (running) {
      this.feed({ type: "pause" });
      await expect(this.pausedHeading()).toBeVisible({ timeout: 2_000 });
    }
  }

  /** Brings the page back to the foreground. */
  async show(): Promise<void> {
    await setHidden(this.page, false);
  }

  /** Taps "Pause" in the HUD; the mirror steps `pause`. */
  async pause(): Promise<void> {
    await this.page.getByRole("button", { name: "Pause" }).click();
    this.feed({ type: "pause" });
    await expect(this.pausedHeading()).toBeVisible({ timeout: 2_000 });
  }

  /** Taps "Resume"; the mirror steps `resume` and the board is measured again. */
  async resume(): Promise<void> {
    await this.page.getByRole("button", { name: "Resume" }).click();
    this.feed({ type: "resume" });
    await expect(this.pausedHeading()).toBeHidden({ timeout: 2_000 });
    await this.measure();
  }

  /** The parsed `neon-pounce:save` value or null. */
  async readSave(): Promise<GameState | null> {
    return readSave(this.page);
  }

  /** The save equals the mirror. */
  async expectSaved(): Promise<void> {
    await expect.poll(() => this.readSave(), { timeout: 2_000 }).toEqual(this.state);
  }

  async waitForServiceWorker(): Promise<void> {
    await waitForServiceWorker(this.page);
  }

  /**
   * Discarded-tab stand-in (E10): hides the page (the app saves), stops all
   * further lifecycle events, closes it and opens the app in a new page of
   * the same context, expecting the pause view.
   */
  async discardAndReopen(): Promise<void> {
    if (!this.discardable) throw new Error("open the game with { discardable: true }");
    await this.hide();
    await this.page.evaluate(() => {
      (window as unknown as { __discarding?: boolean }).__discarding = true;
    });
    const context = this.page.context();
    await this.page.close();
    const page = await context.newPage();
    await preparePage(page, true);
    this.page = page;
    await page.goto("./");
    await this.pauseClock();
    // The mirror is paused already; a second pause changes nothing.
    await this.restored();
  }

  private async pauseClock(): Promise<void> {
    const now = await this.page.evaluate(() => Date.now());
    await this.page.clock.pauseAt(now + 1_000);
  }

  async play(): Promise<void> {
    await this.page.getByRole("button", { name: "Play", exact: true }).click();
    await this.started();
  }

  /** Clicks "Again"; the caller checks the new game before the first frame if it wants. */
  async again(): Promise<void> {
    await this.page.getByRole("button", { name: "Again" }).click();
  }

  async menu(): Promise<void> {
    await this.page.getByRole("button", { name: "Menu" }).click();
  }

  /** Resets the mirror and runs the baseline frame of a new game (no tick). */
  async started(): Promise<void> {
    this.state = newGame(SEED);
    this.events = [];
    await this.measure();
    await this.page.clock.fastForward(FRAME_MS);
  }

  /** The layout measured from the board canvas at the start or resume of a game (canvas CSS px). */
  boardLayout(): Layout {
    if (!this.layout) throw new Error("no game started");
    return this.layout;
  }

  private async measure(): Promise<void> {
    const board = this.page.locator("#board-canvas");
    await expect(board).toBeVisible({ timeout: 5_000 });
    const canvas = await board.boundingBox({ timeout: 5_000 });
    if (!canvas) throw new Error("board canvas not visible");
    this.box = { x: canvas.x, y: canvas.y };
    this.layout = computeLayout(canvas.width, canvas.height);
  }

  /** Advances the page by one frame of `ms` and ticks the mirror the same. */
  async frame(ms = FRAME_MS): Promise<void> {
    await this.page.clock.fastForward(ms);
    this.feed({ type: "tick", ms });
  }

  private feed(input: Input): GameEvent[] {
    const { state, events } = step(this.state, input);
    this.state = state;
    this.events.push(...events);
    return events;
  }

  private point(ring: RingIndex | null): { x: number; y: number } {
    if (!this.layout) throw new Error("no game started");
    const p =
      ring === null ? { x: this.layout.cx, y: this.layout.cy } : ringCentre(this.layout, ring);
    return { x: this.box.x + p.x, y: this.box.y + p.y };
  }

  async tap(ring: RingIndex): Promise<GameEvent[]> {
    for (const ms of graceFrames(this.state)) await this.frame(ms);
    const { x, y } = this.point(ring);
    if (this.touch) await this.page.touchscreen.tap(x, y);
    else await this.page.mouse.click(x, y);
    return this.acted({ type: "tap", ring });
  }

  /** A swipe from the board centre, far beyond the tap threshold. */
  async swipe(): Promise<GameEvent[]> {
    for (const ms of graceFrames(this.state)) await this.frame(ms);
    if (!this.layout) throw new Error("no game started");
    const from = this.point(null);
    const to = { x: from.x + Math.max(4 * TUNING.swipeMinPx, this.layout.size / 3), y: from.y };
    if (this.touch && this.page.context().browser()?.browserType().name() === "chromium") {
      const cdp = await this.page.context().newCDPSession(this.page);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
      for (let i = 1; i <= 5; i++) {
        const p = { x: from.x + ((to.x - from.x) * i) / 5, y: from.y };
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [p] });
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await cdp.detach();
    } else {
      await this.page.mouse.move(from.x, from.y);
      await this.page.mouse.down();
      await this.page.mouse.move(to.x, to.y, { steps: 5 });
      await this.page.mouse.up();
    }
    return this.acted({ type: "swipe" });
  }

  private async acted(input: Input): Promise<GameEvent[]> {
    const events = this.feed(input);
    if (events.length === 0) throw new Error(`mirror ignored ${JSON.stringify(input)}`);
    if (this.state.status === "playing") await this.expectHud();
    return events;
  }

  async run(moves: Move[]): Promise<void> {
    for (const move of moves) {
      if (move.type === "tap") await this.tap(move.ring);
      else await this.swipe();
    }
  }

  /** Swipes until the game is over. */
  async swipeToGameOver(): Promise<void> {
    for (let i = 0; i < 30 && this.state.status !== "over"; i++) await this.swipe();
    expect(this.state.status).toBe("over");
  }

  /** The HUD shows the mirrored state. */
  async expectHud(): Promise<void> {
    const s = this.state;
    const opts = { timeout: 2_000 };
    await expect(this.page.getByTestId("score")).toHaveText(String(s.score), opts);
    await expect(this.page.getByTestId("level")).toHaveText(String(s.level), opts);
    await expect(this.page.getByTestId("lives")).toHaveText(String(s.lives), opts);
    await expect(this.page.getByTestId("discards")).toHaveText(String(s.discards), opts);
    if (s.combo >= 2)
      await expect(this.page.getByTestId("combo")).toHaveText(String(s.combo), opts);
    else await expect(this.page.getByTestId("combo")).toHaveCount(0, opts);
  }
}
