# Phase 03: Generator, bonus pieces and balance

## Interfaces

The core keeps the interface of ARCHITECTURE.md "Rules core" unchanged
(`GameState` already holds `positionBag`, `colourBag` and `lastWasBonus`; no
save format change). New internal module, used by `newGame`, `endTurn` and
the generator tests:

```ts
// src/core/draw.ts (replaces the uniform draw of phase 01)
import type { RngState } from "./rng.ts";
export type DrawInput = Pick<GameState, "rng" | "rings" | "placements" | "positionBag" | "colourBag" | "lastWasBonus">;
export interface DrawResult {
  piece: Piece;
  rng: RngState;
  positionBag: Position[];
  colourBag: Colour[];
  lastWasBonus: boolean;   // true when `piece` is a joker or cleaner
}
/**
 * One spawn: bonus roll, then position, then colour (SPEC.md "Game rules in numbers").
 * `colours` is the colour count of the level at spawn; `refillColours` is true when it
 * differs from the colour count of the previous spawn (the colour bag is then refilled).
 * No bonus roll (no RNG use) while `placements < bonusFromPlacement` or after a bonus piece;
 * otherwise one rng.next(): < jokerChance joker, < jokerChance + cleanerChance cleaner.
 * A bonus piece draws no position or colour and leaves both bags unchanged.
 * Position: weight 1 + positionFreeWeight × free(p) per bag entry, weight 0 for free(p) = 0
 * while placements < forgivingPlacements; empty bag (or all weights 0) is refilled with
 * positionCopies of each position first; one rng.next() × total weight, entries in bag order.
 * Colour: uniform pick from the bag (refilled with colourCopies of 0..colours-1 when empty
 * or refillColours), the drawn entry removed.
 */
export function drawPiece(input: DrawInput, colours: number, refillColours: boolean, tuning?: Tuning): DrawResult;
```

Behaviour of `step` for bonus pieces:

- Joker tap on any ring: fills the first free slot from position 0 clockwise,
  emits `placed` (position = slot filled, points as a segment placement),
  then the normal clear, combo, discard and level handling. Never a mis-tap.
- Cleaner tap on any ring: empties it, `placements + 1`, emits `cleaned`,
  then `ringCleared` `{ byCleaner: true, singleColour: false, points: 0,
  combo: <unchanged combo> }` only when the ring held at least one piece;
  score, discards, combo, longest combo and single-colour count unchanged;
  then `levelUp` and `spawned` as after any placement.

Simulation:

```ts
// sim/bots.ts
export function beginnerBot(): Bot;               // name "beginner"
export function skilledBot(dial: number): Bot;    // name "skilled"
// thinkMs: base + exponential -mean × ln(1 − u) from the bot RNG (SPEC.md "Simulation")

// sim/types.ts
export const DIALS: number[] = [0, 0.25, 0.5, 0.75, 1];
export const DEFAULT_DIAL = 0.5;

// sim/play.ts
export function runSuite(tuning?: Tuning): SuiteResult;
// configs in order: { name: "beginner", dial: null }, then { name: "skilled", dial: d } for each of DIALS

// sim/checks.ts (evaluateChecks moves here from play.ts)
export function evaluateChecks(s: SuiteResult): CheckResult[]; // ids "SIM-02".."SIM-06" in this order
// SIM-02: median placements of skilled at DEFAULT_DIAL in [150, 300] (inclusive)
// SIM-03: median level of beginner >= 4
// SIM-04: beginner median first clear <= 15 with "never" counted as later than any number,
//         and share of games with first clear > 20 or never in [5 %, 25 %] (inclusive)
// SIM-05: the highest median score over DIALS is reached by 0.25, 0.5 or 0.75 (a tie with an end passes)
// SIM-06: skilled at DEFAULT_DIAL scores strictly more than beginner on >= 90 % of seeds (a tie is no win)

// sim/report.ts
export function median(values: number[]): number;
export function quartiles(values: number[]): { min: number; q1: number; median: number; q3: number; max: number };
// q1/q3 by linear interpolation between order statistics (q at index q × (n − 1)); median as median()
```

The report has one section per configuration with median score, median
placements, share of moves with an empty and with a full stock (percent, one
decimal, as `percent()` writes it), the skilled bot's placements as min,
q1, median, q3, max per dial, the beginner's first-clear figures, the
checks table and the tuning values.

## Plans

- [x] 03-01 Core: position and colour bags, bonus roll
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: GEN-01, GEN-02, GEN-03, BONUS-01 | Tests: src/core/draw.test.ts
  - Reads: REQUIREMENTS "Generator", "Bonus segments"; SPEC "Game rules in numbers" (position generator, colour generator, bonus pieces, order of one draw); ARCHITECTURE "Tuning", "Rules core"; CONTEXT.md; this plan's Interfaces
  - Size: ~180 lines in 4 files
  - Adjusts: src/core/game.test.ts, only where a helper assumes every spawned piece is a segment and a test now meets a bonus piece after placement 20 (patch `current` to a segment or let the helper take bonus pieces; what the tests check stays)
  - [x] Replace the uniform draw in `src/core/draw.ts` with `drawPiece` of the Interfaces (bonus roll, weighted position bag with forgiving start, colour bag with refill on a change of the colour count)
  - [x] Use it in `newGame` (`src/core/game.ts`) and `endTurn` (`src/core/turn.ts`), storing the bags and `lastWasBonus` in the state; weights use the rings after the move's clear
  - [x] Run `npx vitest run src/core` and `npm run e2e -- --project mobile-chromium` (the e2e harness mirrors the core, so a changed piece sequence must still play through)

- [x] 03-02 Core: joker and cleaner taps
  - Wave: 2 | Depends on: 03-01 | Review: alone
  - Requirements: BONUS-02, BONUS-03, SCORE-03 | Tests: src/core/game.test.ts
  - Reads: REQUIREMENTS "Bonus segments", "Score"; SPEC "Game rules in numbers" (score, combo, single-colour, cleaner, joker, timeouts); ARCHITECTURE "Rules core"; decisions/joker-landing.md; CONTEXT.md; this plan's Interfaces
  - Size: ~90 lines in 1 file
  - Adjusts: -
  - [x] In `tap` of `src/core/game.ts`: a joker goes through the segment placement path into the first free slot from position 0; a cleaner empties the ring with the events and counters of the Interfaces and ends the turn as a placement

- [x] 03-03 Renderer: joker and cleaner symbols
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: BONUS-04 | Tests: - (manual)
  - Reads: UI-SPEC "Colours", "Board"; CONTEXT.md (flat symbols, no glow)
  - Size: ~70 lines in 1 file
  - Adjusts: -
  - [x] In `src/app/render/board.ts` draw a joker in the centre as a white five-pointed star, a cleaner as a white circle with a diagonal wiper line, and a joker slot in a ring as a white wedge with a small star; no wedge for bonus pieces in the centre

- [x] 03-04 Simulation: skilled bot and thinking times
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: SIM-02, SIM-05, SIM-06 (bots they measure) | Tests: sim/sim.test.ts (SIM_01 keeps passing)
  - Reads: SPEC "Simulation"; ARCHITECTURE "Simulation"; DECISIONS "Bot parameters and check limits", "Simulation waits out the input grace before each bot move"; E1; CONTEXT.md; this plan's Interfaces
  - Size: ~200 lines in 3 files
  - Adjusts: -
  - [x] `sim/bots.ts`: thinking times for both bots and `skilledBot(dial)` with value, discard threshold, blockade, joker and cleaner rules of SPEC.md; `DIALS`, `DEFAULT_DIAL` in `sim/types.ts`
  - [x] `sim/play.ts`: per piece tick the smaller of max(thinking time, grace) and the remaining timer (timeout when thinking time ≥ timer), after a mis-tap re-think with half a new thinking time, error taps on bonus pieces too; `runSuite` plays beginner, then skilled at each of `DIALS`

- [x] 03-05 Simulation: checks and report
  - Wave: 2 | Depends on: 03-04 | Review: alone
  - Requirements: SIM-02, SIM-03, SIM-04, SIM-05, SIM-06, SIM-07 | Tests: sim/checks.test.ts (the `_Limits` rows), sim/sim.test.ts (SIM_07)
  - Reads: REQUIREMENTS "Simulation"; SPEC "Simulation" (measures, hard checks, reported numbers); ARCHITECTURE "Simulation"; DECISIONS "Sim report formatted for Biome"; CONTEXT.md; this plan's Interfaces
  - Size: ~220 lines in 4 files
  - Adjusts: -
  - [x] `sim/checks.ts`: `evaluateChecks` with the five checks and their edge rules from the Interfaces; remove the stub from `sim/play.ts`
  - [x] `sim/report.ts`: `quartiles`, per-configuration sections with score, placements, empty and full stock shares, skilled spread, beginner first-clear figures, checks table, tuning; `sim/cli.ts` imports `evaluateChecks` from its new place

- [x] 03-06 Balance tuning until the checks pass
  - Wave: 3 | Depends on: 03-02, 03-05 | Review: alone
  - Requirements: SIM-02, SIM-03, SIM-04, SIM-05, SIM-06, SIM-08 | Tests: sim/checks.test.ts (the real-suite rows)
  - Reads: SPEC "Game rules in numbers", "Simulation"; DECISIONS "Rules fixed, numbers tunable", "Bot parameters and check limits"; E1; CONTEXT.md (only game numbers change; stop when no set passes)
  - Size: ~60 lines in 3 files plus the regenerated report
  - Adjusts: -
  - [x] Run `npm run sim`; while a check fails, change only game numbers in `src/core/tuning.ts` (level table first, then generator weights and bonus chances); never bots, check limits or rules. If no set passes, stop and report the closest results
  - [x] Update every changed number in the README rules (DOC-02 checks them), regenerate and commit `sim/report.md`, and list every changed tuning value in the plan's report so the main session carries it into SPEC.md "Game rules in numbers"

- [x] 03-07 Documentation
  - Wave: 4 | Depends on: 03-06 | Review: alone
  - Requirements: DOC-01, DOC-02, DOC-03 | Tests: src/docs.test.ts (existing)
  - Reads: SPEC "Documentation", "Simulation"; REQUIREMENTS "Documentation"; CONTEXT.md; README.md
  - Size: ~60 lines in 1 file
  - Adjusts: -
  - [x] README.md "How to play": joker, cleaner and the forgiving start (numbers from the tuning file); "Simulation": both bots, the sorting dial, the five checks, the report and its sign-off; "Architecture": `sim/checks.ts`

## Close

- Unit suite and lint in full: green (182 tests).
- End-to-end: the phase changed the rules core and the board renderer, which every end-to-end test uses, so all ran: `npm run e2e` green on the documentation commit (9 runs across the projects).
- Verifier: no blockers; ARCHITECTURE.md "Simulation" gained `DIALS`, `DEFAULT_DIAL`, `median`, `quartiles` and the location of `evaluateChecks`.
- Manual checks BONUS-04 and SIM-08 wait in CHECKS.md; the phase was closed before them (Chain phases: yes, Manual checks: at the end).
