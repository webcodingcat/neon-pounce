# Phase 02: Full rules

## Interfaces

The core keeps the interface of ARCHITECTURE.md "Rules core" unchanged; this
phase implements `swipe` and `tick` and adds the missing export:

```ts
// src/core/index.ts (new export, implemented in src/core/score.ts)
export function isSingleColour(ring: Slot[]): boolean; // all non-joker segments one colour; jokers only = true; used on full rings
```

Behaviour of `step` that tests and the app build on:

- Event order of one move: `placed` | `discarded` | `gaveUp` | `timeout`
  (a mis-tap emits `mistap` first), then `ringCleared`, `discardReturned`,
  `lifeLost`, `levelUp`, then `spawned`, or `gameOver` instead of `spawned`.
- At game over `status` is `"over"`, `current` keeps the last piece and
  `timerMs` is `null`; every later input returns the state unchanged.
- A mis-tap whose penalty brings `timerMs` to 0 or below emits `mistap`,
  `timeout`, `lifeLost` and `spawned` (or `gameOver`) in the same step.
- `tick` advances `spawnAgeMs` always and `timerMs` when not null; the timer
  runs during the input grace. `pause`/`resume` stay no-ops until phase 05.
- No `discardReturned` event when the stock is already at `discardsMax`.

Browser app (new in this phase):

```ts
// src/app/storage.ts
export const BEST_KEY = "neon-pounce:best";
export function loadBest(): number;              // 0 when absent, unparsable, wrong format or wrong shape (the bad value is removed)
export function saveBest(score: number): void;   // writes { format: 1, score }

// src/app/screens/hud.ts
export interface Hud { update(state: GameState): void; }
export function mountHud(root: HTMLElement): Hud;          // fills #hud; testids score, level, lives, discards, combo

// src/app/screens/start.ts
export function showStart(root: HTMLElement, best: number, onPlay: () => void): () => void; // returns a remover; testid best

// src/app/screens/gameover.ts
export interface GameOverResult { score: number; best: number; newBest: boolean; level: number; singleColourRings: number; longestCombo: number; }
export function showGameOver(root: HTMLElement, r: GameOverResult, onAgain: () => void, onMenu: () => void): () => void;
// testids final-score, best, final-level, final-single-colour, final-combo
```

- Every `data-testid` element's text content is the bare number (best 0 shows
  "—"); labels ("LV", hearts, discard slots) are separate `aria-hidden`
  elements. The `combo` element is in the DOM only while combo ≥ 2.
- Only the visible screen is in the DOM, so a testid is never duplicated.
- Buttons are `<button>` elements with the texts "Play", "Again", "Menu".

## Plans

- [x] 02-01 Core: swipe, timer, mis-taps, lives and game over
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: MOVE-03, MOVE-04, MOVE-05, MOVE-06, MOVE-07, MOVE-08, RULE-01, RULE-06, RULE-07 | Tests: src/core/game.test.ts
  - Reads: REQUIREMENTS "Move", "Rules"; SPEC "Game rules in numbers"; ARCHITECTURE "Tuning", "Rules core"; CONTEXT.md; this plan's Interfaces
  - Size: ~230 lines in 3 files
  - Adjusts: -
  - [x] Split the move handling of `src/core/game.ts` into a new `src/core/turn.ts` (spawn of the next piece with the full timer of the current level, life loss, game over); remove the temporary blockade end of phase 01.
  - [x] Implement `swipe` (discard with stock, give-up costing a life without), `tick` (spawn age, timer, timeout), mis-tap penalties from `mistapPenaltiesMs` (0 on the first, timer-less piece), the input grace and the event order of Interfaces, in `src/core/game.ts` and `src/core/turn.ts`.
  - [x] Update the comment in `sim/bots.ts` that thinking times come in phase 03; run `npm test` (SIM_01 and GEN_04 must stay green).

- [x] 02-02 Core: score, combo, levels and discard return
  - Wave: 2 | Depends on: 02-01 | Review: alone
  - Requirements: RULE-02, RULE-03, RULE-04, RULE-05, LVL-01, LVL-02, SCORE-01, SCORE-02 | Tests: src/core/game.test.ts
  - Reads: REQUIREMENTS "Rules", "Levels", "Score"; SPEC "Game rules in numbers"; ARCHITECTURE "Rules core"; CONTEXT.md; this plan's Interfaces
  - Size: ~200 lines in 4 files
  - Adjusts: -
  - [x] New `src/core/score.ts`: `isSingleColour`, placement and clear points at the multiplier before a level-up (rounded), combo update with cap, level from the placement count; export `isSingleColour` from `src/core/index.ts`.
  - [x] Use it in `src/core/game.ts`/`src/core/turn.ts`: score, combo and longest combo, single-colour count, discard return up to `discardsMax`, `levelUp` event; the next piece's timer and colours follow the new level.
  - [x] Regenerate `sim/report.md` with `npm run sim`.

- [x] 02-03 Input: swipes and pointer capture
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: MOVE-12, MOVE-11 | Tests: src/app/gesture.test.ts, e2e/game.spec.ts (MOVE_11, through 02-06)
  - Reads: REQUIREMENTS "Move"; ARCHITECTURE "Layout and gestures", "Browser app"; EXPERIMENTS E8; Pointer Events reference: `setPointerCapture`
  - Size: ~40 lines in 2 files
  - Adjusts: -
  - [x] `src/app/input.ts`: take pointer capture on pointerdown, emit `swipe` for every gesture `classifyGesture` calls a swipe wherever it started, keep taps as they are; `src/app/gesture.ts` unchanged unless the MOVE-12 test finds a bug.

- [x] 02-04 Storage: best score
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: SCORE-04 | Tests: e2e/game.spec.ts (SCORE_04, through 02-06)
  - Reads: ARCHITECTURE "Save format", "Browser app"; this plan's Interfaces
  - Size: ~60 lines in 1 file
  - Adjusts: -
  - [x] New `src/app/storage.ts` with `loadBest`/`saveBest` as in Interfaces; validation drops a value of another format, unparsable JSON or a wrong shape (non-negative finite number); `localStorage` exceptions are caught.

- [x] 02-05 Screens: start, HUD and game over
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: UI-01, UI-02 | Tests: e2e/game.spec.ts (UI_01, UI_02, through 02-06)
  - Reads: UI-SPEC "Colours", "Typography", "Spacing and grid", "Building blocks", "Views", "Behaviour", "Language of the interface"; ARCHITECTURE "Browser app"; CONTEXT.md; this plan's Interfaces
  - Size: ~320 lines in 5 files
  - Adjusts: -
  - [x] `src/app/screens/hud.ts`: score, "LV n", three hearts (lost ones dimmed), five discard slots, combo "×n" under the score from combo 2; no pause or mute button.
  - [x] `src/app/screens/start.ts` and `src/app/screens/gameover.ts` as overlays (title with slogan "Think fast!", best, "Play"; "GAME OVER", score, best with "New best!", level, single-colour rings, longest combo, "Again", "Menu").
  - [x] Button, overlay and HUD styles in `src/app/style.css`; an overlay root in `index.html` if needed. The UI-05 layout must stay intact.

- [x] 02-06 Game loop, timer arc and wiring
  - Wave: 3 | Depends on: 02-02, 02-03, 02-04, 02-05 | Review: alone
  - Requirements: MOVE-11, UI-01, UI-02, SCORE-04, PLAY-02 | Tests: e2e/game.spec.ts
  - Reads: ARCHITECTURE "Browser app", "Flows"; UI-SPEC "Board", "Views"; EXPERIMENTS E6, E7, E8; CONTEXT.md; this plan's Interfaces
  - Size: ~200 lines in 2 files
  - Adjusts: -
  - [x] `src/app/main.ts`: start screen on load, "Play" and "Again" start `newGame` with a `crypto.getRandomValues` seed, `requestAnimationFrame` loop ticking with `ts - lastTs` capped at 100 ms (first frame after load or new game is a baseline only), HUD update after every step, game over screen with best score saved when beaten, "Menu" back to the start screen.
  - [x] `src/app/render/board.ts`: flat timer arc around the centre disc (full circle = full time of the level, shrinking clockwise, `#ff3d6e` below 1 s, none while `timerMs` is null).

- [x] 02-07 Documentation
  - Wave: 4 | Depends on: 02-06 | Review: alone
  - Requirements: DOC-01, DOC-02, DOC-03 | Tests: src/docs.test.ts
  - Reads: SPEC "Documentation", "Game rules in numbers"; REQUIREMENTS "Documentation"; CONTEXT.md
  - Size: ~80 lines in 1 file
  - Adjusts: -
  - [x] README.md: rewrite "How to play" with the full rules of this phase (timer, mis-tap penalties, swipe and discards, lives, levels, score, combo, game over and best score), every number from the tuning file; update "Development" (e2e tests of the game, the harness) and "Architecture" (screens, storage, frame loop).

## Close

- Unit suite and lint in full: green (141 tests).
- End-to-end selection MOVE_11, UI_01, UI_02, SCORE_04: `npm run e2e -- -g "MOVE_11|UI_01|UI_02|SCORE_04"` ran green on bdeb00b; since then only README.md and planning documents changed, so it counts. The doc-writer's full `npm run e2e` also passed (9 tests).
