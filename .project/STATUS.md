STATUS: MANUAL_CHECK

<!-- Allowed values: IDEA, IDEA_DONE, SPEC_REVIEW, READY, IN_PROGRESS, MANUAL_CHECK, BLOCKED, DONE -->

## Current state

<!-- One or two sentences per line; details belong in the phase folder. -->

- Milestone: 1
- Phase: all phases of milestone 1 merged, F1 included; tagged wcc-milestone-1
- Base branch: wcc/milestone-1
- Last done: phase F1 Feedback fixes merged into wcc/milestone-1; all 30 end-to-end tests green.
- Next: /wcc:report walks through the 5 open manual checks of F1, then /wcc:phase sets DONE.

## Open manual checks

<!-- Requirements verified as "manual" that the user still has to look at,
     one line each: "- UI-04 (03): <requirement>". The guide is in
     phases/<id>/CHECKS.md. /wcc:report walks through them. -->

- AV-11 (F1): In each of the three palettes the user tells all six colours apart at a glance on the phone.
- AV-01 (F1): Re-check of the neon look with the wider gaps between the rings.
- AV-07 (F1): From the first tap a calm menu loop plays on the start screen and its views, and stops when a game starts.
- AV-09 (F1): The game music builds tension in high levels and when the timer runs short.
- UI-08 (F1): The user finds the "How to play" pages clear, the pictures of joker and cleaner included.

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
