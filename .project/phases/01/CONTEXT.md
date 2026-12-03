# CONTEXT: phase 01 Walking skeleton

Confirmed by the user on 2026-12-03.

## Assumptions

- A game starts at once on page load; no start screen, HUD, pause or mute yet; the top strip stays reserved and empty.
- The board is drawn flat in the UI-SPEC palette, without glow or animations; placing and clearing are instant.
- The level stays 1, so only cyan and magenta appear.
- Pieces come from a uniform draw (position out of six, colour out of the level's colours) on the seeded RNG; no joker or cleaner.
- No timer, penalty or swipe: a tap on a taken slot leaves the piece in the centre, a drag of 30 px or more does nothing, taps in the centre disc are ignored.
- Temporary end: when the current piece fits no ring the game ends and the next tap starts a new game; phase 02 replaces this.
- The ring is decided at touch-down, and only counts if the finger moved less than 30 px.
- `npm run sim` runs the beginner bot of SPEC.md (0.55 fullest fitting ring, 8 % wrong ring) on seeds 1 to 200, without thinking times.
- A simulated game ends at a blockade or after 2000 placements; the report counts games that hit the limit.
- `sim/report.md` shows games, placements per game (min, median, max), rings cleared, first clear (median, share later than 20 or never) and the tuning values; no checks yet.
- `sim/report.md` is committed and rewritten by every `npm run sim`.
- The phase writes `.github/workflows/pages.yml` and switches Pages on once with the user's `gh` login, source "GitHub Actions" (GET first; POST, or PUT on 409; verify with GET).
- No service worker or manifest in this phase (phase 05).
- README.md gets "Development", "Architecture" and a short "How to play" of what is built.
- DOC-04 gets no test yet (phase 05); DOC-01 to DOC-03 are tested now.
- UI-05 e2e is a layout test (no scroll, board inside the viewport, scale 1); zoom blocking, browser bars and notch are a manual check on the user's phone (E4, E5).

## Technical

- `TUNING` gets all values of SPEC.md now; `GameState` has its full shape, phase 01 uses rings, current, placements, rng and status.
- Core files `rng.ts` (sfc32), `tuning.ts`, `types.ts`, `game.ts`, `draw.ts` (uniform draw, replaced in phase 03), `index.ts`; taken slot emits `mistap` with `penaltyMs` 0; blockade emits `gameOver`, marked temporary in a comment.
- Layout fractions of board side S: centre disc 0.16 S, ring distance about 0.335 S, ring radius about 0.155 S; HUD strip reserved at 48 px.
- `ringAt` returns null in the centre disc, else the ring whose 60° sector holds the point (ring 0 at 2 o'clock, clockwise); `classifyGesture` built now, its MOVE-12 test in phase 02.
- Canvas scaled by `devicePixelRatio`; board size from a `ResizeObserver` on the board container; seed from `crypto.getRandomValues`.
- Root `height: 100dvh` with safe-area padding; `html, body { height: 100%; overflow: hidden }`; `touch-action: none` and `overscroll-behavior: none` on html, body and canvas; canvas not absolutely positioned; viewport meta adds `maximum-scale=1, user-scalable=no`.
- UI-05 e2e asserts `scrollWidth <= clientWidth`, `scrollHeight <= clientHeight`, `visualViewport.scale === 1` and the canvas rect inside `innerWidth`/`innerHeight`, on Pixel 7, iPhone 13 and 360x640, tagged `@webkit`.
- Simulation follows ARCHITECTURE.md (`sim/bots.ts`, `sim/play.ts`, `sim/report.ts`, `sim/cli.ts`); `evaluateChecks` returns an empty list; `npm run sim` is `node sim/cli.ts`; the unit test writes the report to a temporary path.
- Seed init-script helper comes in phase 02; scaffold smoke test and `GAME_NAME` unit test are replaced (Adjusts).
- `pages.yml`: checkout v7, setup-node v7 (Node 26), configure-pages v6 without inputs, upload-pages-artifact v5 (`dist`), deploy-pages v5 with `environment: github-pages`; permissions contents read, pages write, id-token write; concurrency group `pages`; on pushes to `main`.

## Answers

- none (the planner had no questions)
