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

- [x] 01 Walking skeleton (MOVE-01, MOVE-02, MOVE-09, MOVE-10, GEN-04, SIM-01, SIM-09, UI-05, PWA-02, PLAY-01) → phases/01/
- [x] 02 Full rules (MOVE-03, MOVE-04, MOVE-05, MOVE-06, MOVE-07, MOVE-08, MOVE-11, MOVE-12, RULE-01, RULE-02, RULE-03, RULE-04, RULE-05, RULE-06, RULE-07, LVL-01, LVL-02, SCORE-01, SCORE-02, SCORE-04, UI-01, UI-02, PLAY-02) → phases/02/
- [x] 03 Generator, bonus pieces and balance (GEN-01, GEN-02, GEN-03, BONUS-01, BONUS-02, BONUS-03, BONUS-04, SCORE-03, SIM-02, SIM-03, SIM-04, SIM-05, SIM-06, SIM-07, SIM-08) → phases/03/
- [x] 04 Neon look and sound (AV-01, AV-02, AV-03, AV-04, AV-05) → phases/04/
- [x] 05 Pause, saving, how to play and offline (SAVE-01, SAVE-02, SAVE-03, SAVE-04, UI-03, UI-04, PWA-01) → phases/05/
- [x] F1 Feedback fixes (UI-06, UI-07, UI-08, AV-07, AV-08, AV-09, AV-10, AV-11, MOVE-12) → phases/F1/

## Later

- Polish and balance after the first version: tuning changes guarded by
  `npm run sim`, visual and sound polish, reducible effects (AV-06).
- Packaged store apps with Capacitor: Android (STORE-01), iOS (STORE-02).
