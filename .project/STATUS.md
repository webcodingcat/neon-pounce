STATUS: MANUAL_CHECK

<!-- Allowed values: IDEA, IDEA_DONE, SPEC_REVIEW, READY, IN_PROGRESS, MANUAL_CHECK, BLOCKED, DONE -->

## Current state

<!-- One or two sentences per line; details belong in the phase folder. -->

- Milestone: 2
- Phase: 08 Effects and vibration (waiting for manual checks)
- Base branch: wcc/milestone-2
- Last done: phase 08 effects and vibration merged; milestone 2 built and tagged wcc-milestone-2; 301 unit and 46 e2e tests green, simulation passes.
- Next: /wcc:report walks through the open manual checks (phone); then /wcc:release publishes v1.1.0. Still open from the v1.0.0 release: the user plays a complete game through the public URL, also offline and from the home screen.

## Open manual checks

<!-- Requirements verified as "manual" that the user still has to look at,
     one line each: "- UI-04 (03): <requirement>". The guide is in
     phases/<id>/CHECKS.md. /wcc:report walks through them. -->

- LVL-03 (06): The user finds that the first levels of the faster start pick up pace quickly enough on the phone.
- AV-15 (08): The bigger effects (burst, rising points, board shake) feel satisfying and stay smooth on the phone, also in level 12.
- AV-14 (08): On an Android phone mis-tap, lost life and cleared ring vibrate while "Vibration" is on; on the iPhone the switch is hidden.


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
