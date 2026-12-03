# Tests: phase 01

| Requirement | Behaviour | Level | Test | Plan |
|-------------|-----------|-------|------|------|
| MOVE-01 | a new game and every spawn after a placement show a segment with a position 0..5 and a colour below the level-1 colour count of the tuning file (table over several seeds) | unit | src/core/game.test.ts: Core > MOVE_01 | 01-01 |
| MOVE-02 | a tap on a ring whose slot at the piece's position is free puts the segment with its colour into exactly that slot; no other slot changes | unit | src/core/game.test.ts: Core > MOVE_02_FreeSlot | 01-01 |
| MOVE-02 | a tap on a ring whose slot at the piece's position is taken leaves rings and current piece unchanged | unit | src/core/game.test.ts: Core > MOVE_02_TakenSlot | 01-01 |
| MOVE-09 | the placement that fills the sixth slot of a ring empties that ring in the same step and emits `ringCleared` | unit | src/core/game.test.ts: Core > MOVE_09 | 01-01 |
| GEN-04 | two games with the same seed and the same input sequence give deep-equal states and events after every step | unit | src/core/game.test.ts: Core > GEN_04 | 01-01 |
| MOVE-10 | for each ring: its centre and a point just inside its edge hit it; a point within `tapTolerancePx` outside its edge hits it; a point beyond the margin (outside all rings) gives null; a point in the gap between two neighbouring rings hits the ring with the nearer centre; points inside the centre disc give null (table of cases) | unit | src/app/layout.test.ts: Layout > MOVE_10 | 01-07 |
| SIM-01 | the suite plays the bot on seeds 1 to 200 against the core and every game ends at a blockade or the placement limit | unit | sim/sim.test.ts: Simulation > SIM_01_Suite | 01-03 |
| SIM-01 | writing the report to a given path creates Markdown with number of games, placements min/median/max, first clear and the tuning values | unit | sim/sim.test.ts: Simulation > SIM_01_Report | 01-03 |
| UI-05 | on the device's own viewport and on 360x640 the page does not scroll, `visualViewport.scale` is 1 and the board canvas lies fully inside the viewport (table of viewports) | e2e | e2e/layout.spec.ts: Layout > UI_05 @webkit | 01-04 |
| DOC-01 | every script in `package.json` is named in the "Development" section of README.md | unit | src/docs.test.ts: Docs > DOC_01 | 01-06 |
| DOC-02 | every number in the "How to play" section of README.md is a value of the tuning file | unit | src/docs.test.ts: Docs > DOC_02 | 01-06 |
| DOC-03 | every relative link in README.md resolves to a file in the repository | unit | src/docs.test.ts: Docs > DOC_03 | 01-06 |

Not in the map: SIM-09 and PWA-02 (`none`), PLAY-01 (`manual`), DOC-04
(no in-game text before phase 05).

## Writers

One writer, in this order: src/core/game.test.ts (~150 lines),
src/app/layout.test.ts (~60), sim/sim.test.ts (~70), e2e/layout.spec.ts
(~50), src/docs.test.ts (~80).
