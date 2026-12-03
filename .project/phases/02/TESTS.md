# Tests: phase 02 Full rules

All numbers come from `TUNING` (`src/core/tuning.ts`). Core tests build
states directly (plain JSON) where a situation is hard to reach by play.
E2e tests fix the seed with the init script `crypto.getRandomValues = a => a.fill(42)`,
install the Playwright clock paused, mirror the game with the core imported
into the spec (E6) and advance time with `fastForward` steps below 100 ms
(E7); the first frame after start is a baseline. The harness lives in
`e2e/harness.ts`.

| Requirement | Behaviour | Level | Test | Plan |
|-------------|-----------|-------|------|------|
| MOVE-03 | a tap on a taken slot leaves the segment in the centre and takes 500, 1000, 2000, 4000, 4000 ms off the timer for mis-taps 1 to 5 on the same segment; the count starts again on the next segment | unit | src/core/game.test.ts: Core/MOVE_03 | 02-01 |
| MOVE-04 | a swipe with stock removes the segment, uses one discard, emits `discarded`, costs no life | unit | src/core/game.test.ts: Core/MOVE_04 | 02-01 |
| MOVE-05 | a swipe with stock 0 removes the segment, emits `gaveUp` and `lifeLost`, lives drop by one | unit | src/core/game.test.ts: Core/MOVE_05 | 02-01 |
| MOVE-06 | the segment is lost and a life is lost when the timer runs out, table: by `tick`, by a mis-tap penalty larger than the remaining time | unit | src/core/game.test.ts: Core/MOVE_06 | 02-01 |
| MOVE-07 | the first segment of a game has no timer and survives any `tick` | unit | src/core/game.test.ts: Core/MOVE_07_FirstPiece | 02-01 |
| MOVE-07 | every later segment starts with the full timer of the current level, also right after a level-up | unit | src/core/game.test.ts: Core/MOVE_07_LaterPieces | 02-02 |
| MOVE-08 | after a placement, a discard and a timeout (table) the next segment is spawned in the same step | unit | src/core/game.test.ts: Core/MOVE_08_NextPiece | 02-01 |
| MOVE-08 | a tap and a swipe before 100 ms of spawn age return the state unchanged with no events; at 100 ms they act | unit | src/core/game.test.ts: Core/MOVE_08_Grace | 02-01 |
| MOVE-11 | a tap on a ring places the segment (score rises by the placement points) and a swipe discards it (discards drop by one), with touch in mobile-chromium and mouse in desktop-chromium | e2e | e2e/game.spec.ts: Game/MOVE_11 @desktop | 02-06 |
| MOVE-12 | movements below 30 px are taps, 30 px and more swipes, table over the eight directions and lengths 0, 29, 30, 200 | unit | src/app/gesture.test.ts: Gesture/MOVE_12 | 02-03 |
| RULE-01 | a game starts with 3 lives, and over a long played game (clears, single-colour clears, give-ups) lives never rise | unit | src/core/game.test.ts: Core/RULE_01 | 02-01 |
| RULE-02 | a game starts with 3 discards, and a single-colour clear at stock 5 leaves 5 with no `discardReturned` | unit | src/core/game.test.ts: Core/RULE_02 | 02-02 |
| RULE-03 | clearing a single-colour ring returns one discard and emits `discardReturned`; a mixed ring returns none | unit | src/core/game.test.ts: Core/RULE_03 | 02-02 |
| RULE-04 | `isSingleColour`, table: one colour, one colour with jokers, jokers only (true), two colours, two colours with jokers (false) | unit | src/core/game.test.ts: Core/RULE_04 | 02-02 |
| RULE-05 | combo, table: consecutive clearing placements count up and stop at 6; a non-clearing placement, a give-up and a timeout reset it to 0; a discard and a mis-tap leave it; longest combo follows | unit | src/core/game.test.ts: Core/RULE_05 | 02-02 |
| RULE-06 | losing the last life sets status "over", emits `gameOver` and no `spawned`, and later taps, swipes and ticks change nothing | unit | src/core/game.test.ts: Core/RULE_06 | 02-01 |
| LVL-01 | the level follows the placement count through the level table (each `fromPlacement` boundary, `levelUp` once per rise) and stays 12 beyond the last row | unit | src/core/game.test.ts: Core/LVL_01 | 02-02 |
| LVL-02 | per level 1..12 (table): the next piece's timer equals the level's `timerMs`, its colour is below the level's `colours`, and a placement scores with its multiplier | unit | src/core/game.test.ts: Core/LVL_02 | 02-02 |
| SCORE-01 | a placement scores 10 × multiplier, rounded, table: level 1, level 2, the placement that causes a level-up (old multiplier) | unit | src/core/game.test.ts: Core/SCORE_01 | 02-02 |
| SCORE-02 | a clear adds 100 × multiplier × 3 if single-colour × combo, rounded, table: mixed combo 1, single-colour combo 1, mixed combo 3, single-colour at level 2 combo 6 | unit | src/core/game.test.ts: Core/SCORE_02 | 02-02 |
| UI-01 | during a game the HUD shows score, level, lives, discards and combo matching the mirrored game after placements, a level-up, discards, a give-up and two consecutive clears | e2e | e2e/game.spec.ts: Game/UI_01 | 02-06 |
| UI-02 | at game over the overlay shows score, best, level, single-colour rings and longest combo of the mirrored game, and "Again" shows a new game at once (score 0, 3 lives, 3 discards) | e2e | e2e/game.spec.ts: Game/UI_02 | 02-06 |
| SCORE-04 | a best score reached in one game is shown on the start screen after "Menu", after a page reload, and is kept when a later game scores less | e2e | e2e/game.spec.ts: Game/SCORE_04 | 02-06 |

Existing tests that stay: Core/MOVE_01, MOVE_02_*, MOVE_09, GEN_04,
Layout tests, Simulation SIM_01_*, Docs DOC_01 to DOC_03 (README changes in
02-07). DOC-04 gets its test in phase 05 with the in-game "How to play"; this
phase shows no rule numbers in the game.

## Writers

1. Core: `src/core/game.test.ts` (18 rows added to the existing file, ~550 lines).
2. App and e2e: `src/app/gesture.test.ts` (~40 lines), `e2e/harness.ts` (init script, clock, core mirror, a planner that searches the mirror for moves reaching a target such as two consecutive clears, ~200 lines), `e2e/game.spec.ts` (~220 lines).
