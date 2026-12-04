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

## Later

- Polish and balance after the first version: tuning changes guarded by
  `npm run sim`, visual and sound polish, reducible effects (AV-06).
- Packaged store apps with Capacitor: Android (STORE-01), iOS (STORE-02).
