# Phase 01: Walking skeleton

## Interfaces

New in this phase; the shapes of ARCHITECTURE.md hold, the additions are
marked. Relative imports carry the `.ts` extension.

```ts
// src/core/types.ts (ARCHITECTURE.md "Rules core", unchanged)
export type Position = 0 | 1 | 2 | 3 | 4 | 5;
export type RingIndex = 0 | 1 | 2 | 3 | 4 | 5;
export type Colour = 0 | 1 | 2 | 3 | 4 | 5;
export type Piece =
  | { kind: "segment"; position: Position; colour: Colour }
  | { kind: "joker" }
  | { kind: "cleaner" };
export type Slot = null | { kind: "segment"; colour: Colour } | { kind: "joker" };
export interface GameState { /* full shape of ARCHITECTURE.md, format: 1 */ }
export type Input = /* tap | swipe | tick | pause | resume, ARCHITECTURE.md */;
export type GameEvent = /* ARCHITECTURE.md */;

// src/core/tuning.ts
export interface LevelRow { fromPlacement: number; timerMs: number; colours: number; multiplier: number; }
export interface Tuning { /* all fields of ARCHITECTURE.md "Tuning" */ }
export const TUNING: Tuning;   // starting values of SPEC.md "Game rules in numbers"

// src/core/rng.ts
export type RngState = [number, number, number, number];
export interface Rng { next(): number; int(n: number): number; state(): RngState; }
export function createRng(seed: number): Rng;
export function rngFromState(s: RngState): Rng;

// src/core/game.ts (re-exported with everything above from src/core/index.ts)
export function newGame(seed: number, tuning?: Tuning): GameState;
export function step(state: GameState, input: Input, tuning?: Tuning): { state: GameState; events: GameEvent[] };
export function levelInfo(level: number, tuning?: Tuning): { timerMs: number; colours: number; multiplier: number };
// Phase 01 behaviour: tap on a free slot -> "placed" (points 0), full ring -> "ringCleared"
// in the same step, then "spawned"; tap on a taken slot -> "mistap" with penaltyMs 0, state
// otherwise unchanged; when the new piece fits no ring -> status "over" and "gameOver"
// (temporary, replaced in phase 02). swipe, tick, pause, resume: state unchanged, no events.

// src/app/layout.ts
export interface Point { x: number; y: number; }
export interface Layout { cx: number; cy: number; size: number; centreRadius: number; ringRadius: number; ringDistance: number; }
// addition: `size` = board side S
export const HUD_HEIGHT_PX = 48;
export const BOARD_MARGIN_PX = 96;
export function computeLayout(width: number, height: number): Layout;  // width/height of the area below the HUD; S = min(width, height - BOARD_MARGIN_PX), centred
export function ringCentre(l: Layout, ring: RingIndex): Point;
export function slotAngle(position: Position): number;                  // radians, 0 = 12 o'clock, clockwise (1 o'clock = 30°)
export function ringAt(l: Layout, x: number, y: number, tuning?: Tuning): RingIndex | null; // inside the ring circle or within tuning.tapTolerancePx of its edge, nearer ring centre wins; null elsewhere (finding 01-07)

// src/app/gesture.ts
export function classifyGesture(down: Point, up: Point, tuning?: Tuning): "tap" | "swipe";

// sim/types.ts (ARCHITECTURE.md "Simulation"; additions marked)
export interface Bot { name: string; decide(state: GameState, rng: Rng): BotAction; thinkMs(state: GameState, rng: Rng): number; errorRate: number; }
export type BotAction = { type: "tap"; ring: RingIndex } | { type: "swipe" };
export interface GameResult { seed: number; placements: number; level: number; score: number; firstClearAt: number | null;
  singleColourRings: number; longestCombo: number; movesWithEmptyStock: number; movesWithFullStock: number; moves: number;
  ringsCleared: number;   // addition
  hitLimit: boolean;      // addition: stopped at MAX_PLACEMENTS
}
export interface SuiteResult { configs: { name: string; dial: number | null; games: GameResult[] }[]; tuning: Tuning; }
export interface CheckResult { id: string; passed: boolean; measured: string; limit: string; }
export const SEEDS: number[];            // 1..200
export const MAX_PLACEMENTS = 2000;

// sim/bots.ts, sim/play.ts, sim/report.ts
export function beginnerBot(): Bot;      // thinkMs returns 0 in phase 01
export function playGame(bot: Bot, seed: number, tuning?: Tuning): GameResult;   // bot rng seeded with seed ^ 0x9e3779b9
export function runSuite(tuning?: Tuning): SuiteResult;                          // phase 01: beginner bot only
export function evaluateChecks(s: SuiteResult): CheckResult[];                   // phase 01: []
export function renderReport(s: SuiteResult, checks: CheckResult[]): string;     // Markdown
export function writeReport(path: string, tuning?: Tuning): { suite: SuiteResult; checks: CheckResult[] };  // addition; sim/cli.ts calls it with "sim/report.md"
```

## Plans

- [x] 01-01 Rules core
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: MOVE-01, MOVE-02, MOVE-09, GEN-04 | Tests: src/core/game.test.ts
  - Reads: ARCHITECTURE.md "Tuning", "Rules core"; SPEC.md "Stack", "Game rules in numbers"; CONTEXT.md; E2
  - Size: ~380 lines in 6 files
  - Adjusts: src/core/index.test.ts (delete; it only checks `GAME_NAME`, which this plan removes)
  - [x] Tuning, RNG and types: `src/core/tuning.ts` (all values of SPEC.md), `src/core/rng.ts` (sfc32 seeded from a uint32, `int` via `next`), `src/core/types.ts`
  - [x] Game: `src/core/draw.ts` (uniform draw: `rng.int(6)` position, then `rng.int(colours)` colour; comment that phase 03 replaces it), `src/core/game.ts` (`newGame`, `step`, `levelInfo` with the behaviour under Interfaces; never mutates its argument, no literal game numbers), `src/core/index.ts` re-exports

- [x] 01-05 Pages workflow
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: PWA-02 | Tests: -
  - Reads: SPEC.md "Repository", "Stack" (base path, `version.json`); RESEARCH.md "GitHub Pages enablement"; research/stack.md section 7; CONTEXT.md
  - Size: ~45 lines in 1 file
  - [x] `.github/workflows/pages.yml`: on push to `main`; permissions contents read, pages write, id-token write; concurrency group `pages`; build job (checkout v7, setup-node v7 Node 26 with npm cache, `npm ci`, `npm run build`, configure-pages v6 without inputs, upload-pages-artifact v5 with path `dist`); deploy job with `environment: github-pages` and deploy-pages v5
  - [x] Switch Pages on once with `gh`: `gh api repos/webcodingcat/neon-pounce/pages` (404 = off), then `gh api -X POST repos/webcodingcat/neon-pounce/pages -f build_type=workflow`; on 409 `gh api -X PUT ... -f build_type=workflow`; verify with GET that `build_type` is `workflow`. Report the result; no file changes

- [x] 01-02 Layout and gestures
  - Wave: 2 | Depends on: 01-01 | Review: alone
  - Requirements: MOVE-10 | Tests: src/app/layout.test.ts
  - Reads: ARCHITECTURE.md "Layout and gestures"; UI-SPEC.md "Spacing and grid", "Board"; CONTEXT.md "Technical"
  - Size: ~120 lines in 2 files
  - [x] `src/app/layout.ts`: `computeLayout` (centre disc 0.16 S, ring distance ~0.335 S, ring radius ~0.155 S), `ringCentre` (ring 0 at 2 o'clock, clockwise), `slotAngle`, `ringAt` (null inside the centre disc, else the ring whose 60° sector holds the point, any distance)
  - [x] `src/app/gesture.ts`: `classifyGesture` with `swipeMinPx` from the tuning (its MOVE-12 test follows in phase 02)

- [x] 01-03 Simulation
  - Wave: 2 | Depends on: 01-01 | Review: alone
  - Requirements: SIM-01, SIM-09 | Tests: sim/sim.test.ts
  - Reads: ARCHITECTURE.md "Simulation"; SPEC.md "Simulation" (beginner bot, error rate, measures); CONTEXT.md; E1, E2
  - Size: ~320 lines in 6 files
  - [x] `sim/types.ts`, `sim/bots.ts` (beginner bot: probability 0.55 fullest ring with a free slot at the piece's position, else a uniformly random such ring, ties to the lowest index; error rate 0.08 to a uniformly random other ring; swipe on a blockade), `sim/play.ts` (`playGame` with the bot's own sfc32, stops at status "over" or `MAX_PLACEMENTS`; `runSuite` over `SEEDS`; `evaluateChecks` returns `[]`)
  - [x] `sim/report.ts` (`renderReport`: games, games at the limit, placements min/median/max, rings cleared per game median, first clear median and share later than 20 or never, the tuning values; `writeReport`), `sim/cli.ts` (calls `writeReport("sim/report.md")`, prints a short summary), script `"sim": "node sim/cli.ts"` in `package.json`
  - [x] Run `npm run sim` and commit the generated `sim/report.md`

- [x] 01-04 Browser app
  - Wave: 3 | Depends on: 01-01, 01-02 | Review: alone
  - Requirements: UI-05, PLAY-01, MOVE-02, MOVE-09 (in the browser) | Tests: e2e/layout.spec.ts
  - Reads: ARCHITECTURE.md "Browser app", "Flows"; UI-SPEC.md "Colours", "Spacing and grid", "Board", "Behaviour"; CONTEXT.md; E3, E4, E5; Pointer Events reference (`touch-action`, `pointerdown`/`pointerup`)
  - Size: ~340 lines in 5 files
  - Adjusts: e2e/smoke.spec.ts (delete; superseded by e2e/layout.spec.ts)
  - [x] Page shell: `index.html` (viewport meta adds `maximum-scale=1, user-scalable=no`; root element with a reserved 48 px HUD strip and the board container), `src/app/style.css` (root `height: 100dvh` with safe-area padding, `html, body { height: 100%; overflow: hidden }`, `touch-action: none` and `overscroll-behavior: none` on html, body and canvas, canvas in normal flow, background `#0b0618`, no text selection)
  - [x] `src/app/render/board.ts`: draws ring outlines as six 60° wedges with a gap, filled slots in the palette colour, the current segment as a large wedge in the centre at its slot angle; flat, no glow; canvas scaled by `devicePixelRatio`
  - [x] `src/app/input.ts` (pointerdown stores point and ring via `ringAt`, pointerup sends `tap` only if `classifyGesture` says tap and the ring is not null; no `pointerType` filter) and `src/app/main.ts` (seed from `crypto.getRandomValues`, `newGame`, `ResizeObserver` on the board container -> `computeLayout` and redraw, tap while status "over" starts a new game; temporary, marked in a comment)

- [x] 01-06 Documentation
  - Wave: 4 | Depends on: 01-03, 01-04, 01-05 | Review: alone
  - Requirements: DOC-01, DOC-02, DOC-03 | Tests: src/docs.test.ts
  - Reads: SPEC.md "Documentation", "Repository"; REQUIREMENTS.md "Documentation"; CONTEXT.md; README.md; package.json
  - Size: ~90 lines in 1 file
  - [x] README.md: "How to play" (short: six rings around the centre, each piece keeps its spot, you only choose the ring, a full ring clears; no digits that are not tuning values), "Development" (every script of `package.json` including `sim` and `dev:phone`, unit and e2e tests, the simulation and its report, tuning in `src/core/tuning.ts`, build with `version.json`, deployment through `pages.yml`), "Architecture" (core, app, simulation in a few lines); keep "Prerequisites and setup" and "License"

- [x] 01-07 Taps only on the rings (finding from manual testing)
  - Wave: 5 | Depends on: 01-02, 01-04 | Review: alone
  - Requirements: MOVE-10 | Tests: src/app/layout.test.ts
  - Reads: REQUIREMENTS.md MOVE-10; SPEC.md "Game rules in numbers" (gesture); ARCHITECTURE.md "Tuning", "Layout and gestures"; this PLAN.md "Findings from manual testing"
  - Size: ~40 lines in 3 files
  - [x] `src/core/tuning.ts`: `tapTolerancePx: 10` in `Tuning` and `TUNING`; `src/app/layout.ts`: `ringAt(l, x, y, tuning = TUNING)` returns the ring whose circle (radius `ringRadius`) plus `tapTolerancePx` holds the point, the nearer ring centre where two hold it, null elsewhere and inside the centre disc
  - [x] Check that `src/app/input.ts` still sends no tap for a null ring, so taps beside the rings do nothing

- [x] 01-08 Documentation of the finding
  - Wave: 6 | Depends on: 01-07 | Review: alone
  - Requirements: DOC-02 | Tests: src/docs.test.ts
  - Reads: README.md "How to play"; REQUIREMENTS.md MOVE-10
  - Size: ~3 lines in 1 file
  - [x] README.md "How to play": a tap counts on a ring or just beside its edge; taps elsewhere do nothing

## Close

- Unit suite, lint and type check in full: green on 4aa85ec.
- End-to-end selection: `npm run e2e -- -g "UI_05"`, 4 passed on 4aa85ec (both projects).
- Verifier: no blockers, no decisions, no backlog; manual checks in CHECKS.md.
- Waits for the manual check (ROADMAP "Stops for: manual check"); not merged yet.

## Findings from manual testing

- change (2026-12-03, /wcc:report): MOVE-10 changed: a tap hits a ring only inside its circle or within `TUNING.tapTolerancePx` = 10 CSS px of its edge; where the margins of two rings overlap the ring with the nearer centre wins; any other point (beside the rings, centre disc included) gives null and is ignored with no penalty.
  - What the user did: during the UI-05 check, double-tapped well outside the rings on the phone.
  - What happened: the piece landed in the ring nearest to the tap, because `ringAt` used the 60° sector at any distance.
  - What is expected now: nothing happens for taps beside the rings; taps on a ring or just next to its edge still place the piece there.
  - Changed sections: REQUIREMENTS.md MOVE-10; SPEC.md "Game rules in numbers" (gesture); ARCHITECTURE.md "Tuning" (`tapTolerancePx`) and "Layout and gestures" (`ringAt` with optional `tuning`); ROADMAP.md phase 01 success criterion 1; DECISIONS.md "Taps count only on the rings".
  - To build: `tapTolerancePx: 10` in `src/core/tuning.ts`, `ringAt` in `src/app/layout.ts`, the MOVE-10 row in TESTS.md and its table in `src/app/layout.test.ts` (points inside each ring, within the margin, beyond the margin, in the gap between two rings, in the centre disc), and README.md if it describes where to tap.
- Finding MOVE-10 (plans 01-07, 01-08): unit suite, lint and type check green on 1a91704; `npm run e2e -- -g "UI_05"` 4 passed on 86689b3 (later commits change only tests and documents); verifier blocker (centre-disc test gap) fixed in 1a91704; PLAY-01 asked again and fits.
