STATUS: MANUAL_CHECK

<!-- Allowed values: IDEA, IDEA_DONE, SPEC_REVIEW, READY, IN_PROGRESS, MANUAL_CHECK, BLOCKED, DONE -->

## Current state

<!-- One or two sentences per line; details belong in the phase folder. -->

- Milestone: 1
- Phase: all phases of milestone 1 merged; tagged wcc-milestone-1
- Base branch: wcc/milestone-1
- Last done: phase 05 Pause, saving, how to play and offline merged into wcc/milestone-1, closed before its manual check UI-04; all end-to-end tests green.
- Next: /wcc:report walks through the 8 open manual checks, then /wcc:phase records them and sets DONE.

## Open manual checks

<!-- Requirements verified as "manual" that the user still has to look at,
     one line each: "- UI-04 (03): <requirement>". The guide is in
     phases/<id>/CHECKS.md. /wcc:report walks through them. -->

- PLAY-02 (02): On the user's phone a game with the full rules runs up to game over, and timer, penalties, lives and levels are noticeable.
- BONUS-04 (03): Joker and cleaner show as symbols of their own, never as wedges, and are recognisable at a glance.
- SIM-08 (03): The user signs off the report on the discard stock and the spread of the game length.
- AV-01 (04): Board, segments, timer arc, flight into the slot and ring clearing have the neon-glow look of UI-SPEC.md.
- AV-02 (04): The game runs smoothly on the user's phone, also in level 12.
- AV-03 (04): Synthwave music plays during a game and continues after the app returns from the background.
- AV-04 (04): Placement, mis-tap, discard, ring clear, single-colour ring, life lost and game over each have their own sound effect.
- UI-04 (05): A test person who has not seen the game reads the position sentence and plays without reading the position as a direction.

## Open decisions

<!-- Questions only the user can answer: findings that would change
     REQUIREMENTS.md, SPEC.md or ARCHITECTURE.md, and wishes not yet taken
     up. One question each, with context, options and a recommendation.
     /wcc:phase asks those of its phase at its start, /wcc:change takes
     answers any time. -->

- none

## If BLOCKED

- Reason: -
- Decision needed: -
