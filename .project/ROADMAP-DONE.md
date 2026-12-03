# ROADMAP DONE

Full entries of finished phases, moved here unchanged when a phase closes;
ROADMAP.md keeps one line per finished phase. Newest first. No skill reads
this file; it keeps the details for looking things up.

## Milestone 1

- [ ] 02 Full rules: timer, mis-tap penalties, swipe and discards, lives,
      levels, score, combo, game over with "Again" and the best score.
      Pieces still come from the plain uniform draw of phase 01 (no bonus
      pieces); phase 03 builds the real generator.
      Requirements: MOVE-03, MOVE-04, MOVE-05, MOVE-06, MOVE-07, MOVE-08,
      MOVE-11, MOVE-12, RULE-01, RULE-02, RULE-03, RULE-04, RULE-05,
      RULE-06, RULE-07, LVL-01, LVL-02, SCORE-01, SCORE-02, SCORE-04,
      UI-01, UI-02, PLAY-02.
      Depends on: 01.
      Success criteria:
      1. The timer runs from the second segment on, a mis-tap visibly costs
         time and a timeout costs a life.
      2. A swipe discards while the stock lasts and costs a life when it is
         empty.
      3. Score, level, lives, discards and combo change on screen as the
         rules say, and the level speeds the game up.
      4. At game over the result and the best score appear, and "Again"
         starts a new game at once.
      Stops for: manual check.
- [ ] 01 Walking skeleton: walking skeleton including the test harness
      against the real environment (Playwright with mobile Chromium and
      mobile WebKit), the CI and the Pages workflow. A segment appears,
      a tap on a ring places it, a full ring clears; a first bot plays
      through `npm run sim`.
      Requirements: MOVE-01, MOVE-02, MOVE-09, MOVE-10, GEN-04, SIM-01,
      SIM-09, UI-05, PWA-02, PLAY-01. Pieces come from a plain uniform
      draw on the seeded RNG until phase 03 builds the generator.
      Success criteria:
      1. On the user's phone the board fills the portrait screen and a tap
         on a ring (or within a small margin around it) puts the segment
         into that ring at its fixed position; taps beside the rings do
         nothing.
      2. A ring with six segments clears at once.
      3. `npm run sim` plays bot games and writes `sim/report.md`.
      4. The CI runs lint, type check, unit tests, build and the e2e tests
         in both browsers and is green.
      Stops for: manual check.
