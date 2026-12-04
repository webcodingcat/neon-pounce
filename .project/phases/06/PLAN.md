# Phase 06: Faster start

## Interfaces

None new. The phase changes only values: the level rows of `TUNING`
(`src/core/tuning.ts`), the module constant `BEGINNER_THINK_MEAN_MS` in
`sim/bots.ts` and the exported limit `BEGINNER_MEDIAN_LEVEL_MIN` in
`sim/checks.ts`. Every signature in ARCHITECTURE.md "Tuning" and
"Simulation" stays as it is.

## Plans

- [x] 06-01 Faster start table, faster beginner bot, SIM-03 at level 7
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: LVL-02, SIM-03 | Tests: src/core/game.test.ts, sim/checks.test.ts
  - Reads: REQUIREMENTS LVL-01, LVL-02, SIM-03; SPEC "Game rules in numbers"
    (level table), "Simulation"; ARCHITECTURE "Tuning", "Simulation";
    DECISIONS "Beginners reach level 7", "Two test rows per hard check";
    EXPERIMENTS E13, E14
  - Size: ~40 lines in 5 files
  - Adjusts: -
  - [x] Set levels 1 to 4 in `src/core/tuning.ts` to 0/4.5 s, 8/4.3 s,
    18/4.1 s and 40/4.0 s, with colours and multipliers unchanged and rows
    5 to 12 untouched. Set `BEGINNER_THINK_MEAN_MS` in `sim/bots.ts` to 700
    and `BEGINNER_MEDIAN_LEVEL_MIN` in `sim/checks.ts` to 7.
  - [x] Run `npm run sim` and commit the rewritten `sim/report.md`. The
    console output must match the expected output in E14; if a check fails,
    the plan stops (E14 shows all checks passing on four seed ranges).
    Run `npm test` (LVL_01, LVL_02, the SIM rows, DOC_02 and DOC_04). DOC_02
    is expected to fail until 06-02 updates the README.

- [x] 06-02 Documentation
  - Wave: 2 | Depends on: 06-01 | Review: alone
  - Requirements: DOC-01, DOC-02, DOC-03, DOC-04 | Tests: src/docs.test.ts
  - Reads: REQUIREMENTS DOC; SPEC "Documentation", "Game rules in numbers",
    "Simulation"; EXPERIMENTS E14 (expected `npm run sim` output); the
    console output of `npm run sim` after 06-01
  - Size: ~40 lines in 1 file
  - Adjusts: -
  - [x] Update `README.md`. In "How to play" > "Levels", set table rows 1
    to 4 to the new tuning values. In "Development" > "Simulation", replace
    the quoted output with the real output of `npm run sim`, change the
    beginner's thinking time in "Bots" to 900 ms plus 700 ms on average, and
    change the SIM-03 line in "Checks" to "level 7 or higher". Check that
    the in-game "How to play" needs no change, since its timer numbers come
    from the tuning file. Then run `npx vitest run src/docs.test.ts`.

## Close

- `npm run e2e` (all) at ba76afa: 30 passed; unit 275 passed, lint and typecheck green; verifier: no blockers, no architecture differences. Closed before its manual check LVL-03 (Chain phases, manual checks at the end).
