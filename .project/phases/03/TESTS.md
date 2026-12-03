# Tests: phase 03 Generator, bonus pieces and balance

All numbers come from `TUNING` (`src/core/tuning.ts`) and the limits of
REQUIREMENTS.md. Generator tests call `drawPiece` of `src/core/draw.ts` with
states built directly and RNG states from `createRng(seed).state()`;
statistical rows use fixed seeds and a tolerance of at least four standard
deviations, so they are deterministic and not flaky. Core tests reuse the
helpers of `src/core/game.test.ts`. The real-suite checks run `runSuite()`
once per file (`beforeAll`) and share the result; the `_Limits` rows feed
`evaluateChecks` with small synthetic `SuiteResult`s. BONUS-04 and SIM-08
are manual and have no row; DOC-01 to DOC-03 keep their tests in
`src/docs.test.ts`; DOC-04 waits for the in-game "How to play" of phase 05.

| Requirement | Behaviour | Level | Test | Plan |
|-------------|-----------|-------|------|------|
| GEN-01 | from an empty bag, with every slot free and no bonus roll, 6 × positionCopies consecutive segment draws hold each position exactly positionCopies times, and the next draw comes from a refilled bag | unit | src/core/draw.test.ts: Generator/GEN_01_Bag | 03-01 |
| GEN-01 | weighting: with a bag of two positions p and q and placements ≥ forgivingPlacements, the share of p over 2000 RNG seeds matches (1 + w × free(p)) / ((1 + w × free(p)) + (1 + w × free(q))), table of free counts 6/0, 3/1, 2/2 | unit | src/core/draw.test.ts: Generator/GEN_01_Weight | 03-01 |
| GEN-02 | with placements < forgivingPlacements a position taken in all six rings is never drawn over many seeds, also when it is the only entry left in the bag (the bag is refilled first); at placements = forgivingPlacements it can be drawn | unit | src/core/draw.test.ts: Generator/GEN_02 | 03-01 |
| GEN-03 | at a level colour count k (table k = 2..6), 2 × k consecutive draws from an empty colour bag hold each colour 0..k−1 exactly colourCopies times | unit | src/core/draw.test.ts: Generator/GEN_03_Bag | 03-01 |
| GEN-03 | when the colour count changes (refill flag set) the remaining bag is dropped and the next draws come from a full bag of the new level's colours | unit | src/core/draw.test.ts: Generator/GEN_03_LevelChange | 03-01 |
| BONUS-01 | bonus pieces, table: placements < bonusFromPlacement never give one; a draw after a bonus piece is never one; from bonusFromPlacement the shares of jokers and cleaners over 20000 seeds match jokerChance and cleanerChance | unit | src/core/draw.test.ts: Generator/BONUS_01 | 03-01 |
| BONUS-02 | a joker tapped on rings with 0 to 5 filled slots in different gap patterns (table) fills the first free slot clockwise from position 0, emits `placed` with that position and the placement points, and is never a mis-tap | unit | src/core/game.test.ts: Core/BONUS_02_Landing | 03-02 |
| BONUS-02 | a joker completing a ring whose other slots hold one colour clears it as single-colour (triple clear points, discard returned) | unit | src/core/game.test.ts: Core/BONUS_02_AnyColour | 03-02 |
| BONUS-03 | a cleaner tapped on a partly filled, a nearly full and an empty ring (table) leaves that ring empty and the other rings unchanged, emits `cleaned`, and placements rise by one | unit | src/core/game.test.ts: Core/BONUS_03 | 03-02 |
| SCORE-03 | a cleaner on a filled mixed and a filled single-colour ring (table) leaves score, discards, combo and single-colour count unchanged and emits `ringCleared` with byCleaner true and points 0 | unit | src/core/game.test.ts: Core/SCORE_03 | 03-02 |
| SIM-02 | in the real suite the skilled bot's median placements at dial 0.5 lie in [150, 300] and `evaluateChecks` reports SIM-02 passed | unit | sim/checks.test.ts: Checks/SIM_02 | 03-06 |
| SIM-02 | check logic, table of medians 149, 150, 300, 301: fail, pass, pass, fail | unit | sim/checks.test.ts: Checks/SIM_02_Limits | 03-05 |
| SIM-03 | in the real suite the beginner's median level is at least 4 and SIM-03 is reported passed | unit | sim/checks.test.ts: Checks/SIM_03 | 03-06 |
| SIM-03 | check logic, table of median levels 3, 3.5, 4: fail, fail, pass | unit | sim/checks.test.ts: Checks/SIM_03_Limits | 03-05 |
| SIM-04 | in the real suite the beginner's median first clear (never counted as latest) is ≤ 15 and 5 to 25 % of games clear first later than 20 or never, and SIM-04 is reported passed | unit | sim/checks.test.ts: Checks/SIM_04 | 03-06 |
| SIM-04 | check logic, table: median 15 / 16, late shares 4.5 %, 5 %, 25 %, 25.5 %, and games that never clear counted as late and pulling the median up | unit | sim/checks.test.ts: Checks/SIM_04_Limits | 03-05 |
| SIM-05 | in the real suite the best median score of dials 0, 0.25, 0.5, 0.75, 1 lies at 0.25, 0.5 or 0.75 and SIM-05 is reported passed | unit | sim/checks.test.ts: Checks/SIM_05 | 03-06 |
| SIM-05 | check logic, table: best at 0 fail, best at 1 fail, best at 0.5 pass, an end tied with the best middle pass | unit | sim/checks.test.ts: Checks/SIM_05_Limits | 03-05 |
| SIM-06 | in the real suite the skilled bot at dial 0.5 scores more than the beginner on the same seed in at least 90 % of seeds and SIM-06 is reported passed | unit | sim/checks.test.ts: Checks/SIM_06 | 03-06 |
| SIM-06 | check logic, table: 179 and 180 wins of 200 (fail, pass), and equal scores counted as no win | unit | sim/checks.test.ts: Checks/SIM_06_Limits | 03-05 |
| SIM-07 | the rendered report of a suite shows, in each dial's section, the share of moves with an empty and with a full stock as computed from the games, and the skilled bot's min, q1, median, q3 and max placements from `quartiles` | unit | sim/sim.test.ts: Simulation/SIM_07 | 03-05 |

## Writers

- Core: `src/core/draw.test.ts` (new, ~250 lines) and additions to
  `src/core/game.test.ts` (~130 lines).
- Simulation: `sim/checks.test.ts` (new, ~230 lines) and SIM_07 in
  `sim/sim.test.ts` (~50 lines).
