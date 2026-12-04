STATUS: MANUAL_CHECK

<!-- Allowed values: IDEA, IDEA_DONE, SPEC_REVIEW, READY, IN_PROGRESS, MANUAL_CHECK, BLOCKED, DONE -->

## Current state

<!-- One or two sentences per line; details belong in the phase folder. -->

- Milestone: 1
- Phase: all phases of milestone 1 merged, F1 included; tagged wcc-milestone-1
- Base branch: wcc/milestone-1
- Last done: findings from manual testing of F1 built and merged into wcc/milestone-1 (cleaner scoring, chiptune music, menu loop on pause and game over, silence in the background); all 30 end-to-end tests green.
- Next: /wcc:phase builds the second findings of F1 (no playback audio session, bass octave jumps instead of the hi-hat), then asks AV-07 and AV-09 again; the local tag wcc-milestone-1 moves to the end of that work.

## Open manual checks

<!-- Requirements verified as "manual" that the user still has to look at,
     one line each: "- UI-04 (03): <requirement>". The guide is in
     phases/<id>/CHECKS.md. /wcc:report walks through them. -->

- AV-07 (F1): From the first tap a calm menu loop plays on the start, pause and game-over screens, gives way to the game music while a game runs, and falls silent in the background.
- AV-09 (F1): The game music builds tension: the user finds it driving in high levels and when the timer runs short.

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
