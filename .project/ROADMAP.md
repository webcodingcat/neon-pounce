# ROADMAP: Neon Pounce

<!-- A milestone is a version: it ends with all end-to-end tests and a tag.
     A phase is a slice of it that runs and can be checked.
     /wcc:report (or /wcc:phase from FEEDBACK.md) inserts feedback
     phases (F1, ...) for reported bugs,
     /wcc:change backlog phases (B1, ...) for backlog items the user takes
     in, and further milestones before "Later".
     A finished phase shrinks to one line; its full entry moves to
     ROADMAP-DONE.md. -->

Play sessions run on the user's phone against `npm run dev:phone` in the
local network. Install and offline on the phone need HTTPS and are checked at
the release (SPEC.md "Release").

## Milestone 1: first version (v1.0.0)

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
- [ ] 03 Generator, bonus pieces and balance: the bag-and-weight position
      generator with forgiving start, the colour bag, joker and cleaner,
      the beginner and skilled bots with the sorting dial, all five hard
      checks, the report, and tuning until the checks pass.
      Requirements: GEN-01, GEN-02, GEN-03, BONUS-01, BONUS-02, BONUS-03,
      BONUS-04, SCORE-03, SIM-02, SIM-03, SIM-04, SIM-05, SIM-06, SIM-07,
      SIM-08.
      Depends on: 02.
      Success criteria:
      1. `npm run sim` passes the checks for goals 1, 2, 3, 4a and 5 and
         the unit tests fail when one of them fails.
      2. The report shows the discard stock per dial setting and the spread
         of the game length, and the user signs it off.
      3. Joker and cleaner appear in play as their own symbols and behave as
         the rules say.
      Stops for: manual check.
- [ ] 04 Neon look and sound: the full look of UI-SPEC.md with glow and
      animations, synthwave music, sound effects and the mute switch.
      Requirements: AV-01, AV-02, AV-03, AV-04, AV-05.
      Depends on: 02.
      Success criteria:
      1. Board, pieces, timer arc and animations glow as UI-SPEC.md
         describes and run smoothly on the user's phone up to level 12.
      2. Music plays during a game, every listed event has its own sound,
         and sound comes back after the app was in the background.
      3. The mute switch silences everything at once and stays set after a
         reload.
      Stops for: manual check.
- [ ] 05 Pause, saving, how to play and offline: pause button and
      background pause, continuous saving with resume after reload,
      "How to play" with the position sentence, offline play, the test with
      a test person.
      Requirements: SAVE-01, SAVE-02, SAVE-03, SAVE-04, UI-03, UI-04,
      PWA-01.
      Depends on: 02.
      Success criteria:
      1. Pause and leaving the app hide the board and stop the timer.
      2. After a reload or a discarded tab the running game comes back
         paused, exactly as it was.
      3. "How to play" opens with the position sentence and is reachable
         from start and pause screen.
      4. The built game loads and plays without network after the first
         visit.
      5. A test person who has not seen the game passes the test of SPEC.md
         "Manual test with a test person".
      Stops for: manual check.

## Later

- Polish and balance after the first version: tuning changes guarded by
  `npm run sim`, visual and sound polish, reducible effects (AV-06).
- Packaged store apps with Capacitor: Android (STORE-01), iOS (STORE-02).
