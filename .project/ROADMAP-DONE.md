# ROADMAP DONE

Full entries of finished phases, moved here unchanged when a phase closes;
ROADMAP.md keeps one line per finished phase. Newest first. No skill reads
this file; it keeps the details for looking things up.

## Milestone 1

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
