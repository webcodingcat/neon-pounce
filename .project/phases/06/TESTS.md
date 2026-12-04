# Tests: phase 06 Faster start

| Requirement | Behaviour | Level | Test | Plan |
|-------------|-----------|-------|------|------|
| LVL-02 | each level sets timer, colours and multiplier from the level table, one case per level of the new table (existing test, reads TUNING, unchanged) | unit | src/core/game.test.ts: Core/LVL_02 | 06-01 |
| SIM-03 | the beginner bot's median level on the real suite is at least 7 and the SIM-03 check passes (existing test, follows the exported limit) | unit | sim/checks.test.ts: Checks/SIM_03 | 06-01 |
| SIM-03 | the check fails at median 6 and 6.5 and passes at median 7 (synthetic suites; the cases move from 3, 3.5 and 4 to the new limit) | unit | sim/checks.test.ts: Checks/SIM_03_Limits | 06-01 |

DOC-01 to DOC-04 keep their existing tests in `src/docs.test.ts` (`Docs/DOC_01` to
`Docs/DOC_04`). They read the tuning file and `package.json`, so they need no
new rows; 06-02 makes them pass.

Writers: one writer, `sim/checks.test.ts` (changes the cases of
`SIM_03_Limits`, ~5 lines). The other rows run as they are.
