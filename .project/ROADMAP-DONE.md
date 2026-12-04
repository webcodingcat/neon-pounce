# ROADMAP DONE

Full entries of finished phases, moved here unchanged when a phase closes;
ROADMAP.md keeps one line per finished phase. Newest first. No skill reads
this file; it keeps the details for looking things up.

## Milestone 2

- [x] 06 Faster start (LVL-02, LVL-03, SIM-03) → wcc-milestone-2
- [x] 07 Settings view (AV-10, AV-12, AV-13) → wcc-milestone-2
- [x] 08 Effects and vibration (AV-06, AV-14, AV-15) → wcc-milestone-2

- [ ] 08 Effects and vibration: "Reduced effects" (following the device
      until set), vibration on mis-tap, lost life and cleared ring, and the
      bigger clear burst, score pop-up and board shake.
      Requirements: AV-06, AV-14, AV-15 (adding the switches "Reduced
      effects" and "Vibration" to the "Settings" view of phase 07).
      Depends on: 07.
      Success criteria:
      1. With reduced effects on, the board has no glow and no animations;
         with the device set to reduce motion it starts on.
      2. On an Android phone mis-tap, lost life and cleared ring vibrate
         while "Vibration" is on; on the iPhone the switch is hidden.
      3. A cleared ring bursts with its points rising, a lost life shakes
         the board, and the game stays smooth in level 12.
      Stops for: manual check.
- [ ] 07 Settings view: "Settings" replaces "Colours" on the start screen
      and is also reachable from the pause screen, with the palettes and the
      switches "Music" and "Sound effects" (the switches "Reduced effects"
      and "Vibration" follow in phase 08); all remembered across reloads.
      Requirements: AV-10, AV-12, AV-13.
      Depends on: -.
      Success criteria:
      1. "Settings" opens from start and pause screen and returns to where it
         was opened.
      2. Music and effects can be switched off separately; the speaker
         button still silences everything.
      3. Palette and switches survive a reload.
      Stops for: -.
- [ ] 06 Faster start: level 1 with 4.5 s and earlier level-ups in the
      first levels, retuned until the simulation checks pass, README rules
      table and "How to play" numbers following the tuning file.
      Requirements: LVL-02, LVL-03, SIM-03.
      Depends on: -.
      Success criteria:
      1. A new game gives 4.5 s per piece, level 2 comes at placement 8 and
         level 3 at placement 18.
      2. `npm run sim` passes all checks with the new table and the faster
         beginner bot, whose median game reaches level 7.
      3. On the user's phone the first levels pick up pace quickly enough.
      Stops for: manual check.

## Milestone 1

- [x] 01 Walking skeleton (MOVE-01, MOVE-02, MOVE-09, MOVE-10, GEN-04, SIM-01, SIM-09, UI-05, PWA-02, PLAY-01) → wcc-milestone-1
- [x] 02 Full rules (MOVE-03, MOVE-04, MOVE-05, MOVE-06, MOVE-07, MOVE-08, MOVE-11, MOVE-12, RULE-01, RULE-02, RULE-03, RULE-04, RULE-05, RULE-06, RULE-07, LVL-01, LVL-02, SCORE-01, SCORE-02, SCORE-04, UI-01, UI-02, PLAY-02) → wcc-milestone-1
- [x] 03 Generator, bonus pieces and balance (GEN-01, GEN-02, GEN-03, BONUS-01, BONUS-02, BONUS-03, BONUS-04, SCORE-03, SIM-02, SIM-03, SIM-04, SIM-05, SIM-06, SIM-07, SIM-08) → wcc-milestone-1
- [x] 04 Neon look and sound (AV-01, AV-02, AV-03, AV-04, AV-05) → wcc-milestone-1
- [x] 05 Pause, saving, how to play and offline (SAVE-01, SAVE-02, SAVE-03, SAVE-04, UI-03, UI-04, PWA-01) → wcc-milestone-1
- [x] F1 Feedback fixes (UI-06, UI-07, UI-08, AV-07, AV-08, AV-09, AV-10, AV-11, MOVE-12) → wcc-milestone-1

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
