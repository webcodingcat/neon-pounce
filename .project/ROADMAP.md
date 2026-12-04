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

Done: phases 01–05, F1; tag wcc-milestone-1; version v1.0.0

## Milestone 2: polish and balance (v1.1.0)

Done: phases 06–08; tag wcc-milestone-2; version v1.1.0

## Later

- Further polish and balance after milestone 2: tuning changes guarded by
  `npm run sim`, visual and sound polish.
- Packaged store apps with Capacitor: Android (STORE-01), iOS (STORE-02).
