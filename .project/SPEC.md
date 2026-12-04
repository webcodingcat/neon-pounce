# SPEC: Neon Pounce

Goals and non-goals are in IDEA.md, the requirements in REQUIREMENTS.md.

## Stack

Reasoning and sources in DECISIONS.md and `research/stack.md`.

- Node.js 26 LTS (26.13 or newer); npm as package manager.
- TypeScript 7.0.2 (`tsc --noEmit` for type checks only), with
  `erasableSyntaxOnly` and `verbatimModuleSyntax`: no enums, no parameter
  properties, `import type` for types, `.ts` extensions in relative imports,
  so the core runs unchanged in Node and in the browser build.
- Vite 8.4.1 (dev server, build), `base: "/neon-pounce/"`, configurable
  through the environment variable `BASE_PATH` for later packaging; the
  environment variable `NO_SW=1` builds without service worker
  registration (for Capacitor). The build writes `version.json` as
  `{ "version": "<version of package.json>" }`.
- vite-plugin-pwa 2.0.0 (Workbox 7) for manifest and precaching service
  worker; `start_url`, `scope` and `id` set explicitly to the base path.
- Rendering: plain Canvas 2D with glow pre-rendered once into offscreen
  canvases (no `shadowBlur` per frame); no rendering library.
- Sound: Web Audio API with procedural synthesis at runtime (music sequencer
  and effects are code, no audio files, no library).
- Seeded randomness: own sfc32 generator in `src/core/rng.ts` (state of four
  uint32, savable).
- Simulation: run directly with Node's type stripping (`node sim/cli.ts`),
  no extra runner.
- Vitest 5.1.2 (unit tests, simulation checks); `@types/node` 26 for the
  simulation's Node imports.
- Playwright 1.65.2 (`@playwright/test`) for e2e: project "mobile-chromium"
  (`devices["Pixel 7"]`, `hasTouch`) for all e2e tests, project "mobile-webkit"
  (`iPhone 13` preset) for the smoke subset tagged `@webkit`; a desktop
  Chromium project for the mouse case of MOVE-11. Swipes are sent as pointer
  events, which all three engines support.
- Biome 2.6.10 for lint and format (one `biome.json`).
- Module or package name: `neon-pounce` (npm package name, not published);
  source folders `src/core`, `src/app`, `sim`, `e2e`.

## Game rules in numbers

Starting values of `src/core/tuning.ts`. The rules are fixed (IDEA.md); these
numbers may be tuned until the simulation checks pass and the user's play
sessions feel right. Times in ms in code.

- Lives 3. Discards: start 3, maximum 5, +1 per single-colour ring.
- Mis-tap penalties on one piece: 500, 1000, 2000, then 4000 ms for every
  further one.
- Input grace after a spawn: 100 ms.
- Gesture: a movement between pointer down and up is a swipe, in any
  direction, only when it is at least 30 CSS px long, does not end on the
  ring it started on (by the tap rule below), and averages at least
  0.3 CSS px per ms from down to up; everything else is a tap, decided for
  the ring under the touch-down point. A tap counts for a ring inside its
  circle or within 10 CSS px of its edge (the ring with the nearer centre
  where two overlap); taps anywhere else, the centre disc included, are
  ignored, with no penalty.
- Levels rise by placements (taps that landed a piece, cleaner included).
  The level multiplier replaces "level" in the score formulas of IDEA.md.

| Level | from placement | timer s | colours | multiplier |
|------:|---------------:|--------:|--------:|-----------:|
| 1 | 0 | 4.5 | 2 | 1.00 |
| 2 | 8 | 4.3 | 2 | 1.25 |
| 3 | 18 | 4.1 | 3 | 1.50 |
| 4 | 40 | 4.0 | 3 | 1.75 |
| 5 | 55 | 3.9 | 4 | 2.00 |
| 6 | 75 | 3.6 | 4 | 2.25 |
| 7 | 95 | 3.3 | 5 | 2.50 |
| 8 | 120 | 3.0 | 5 | 2.75 |
| 9 | 145 | 2.7 | 6 | 3.00 |
| 10 | 175 | 2.4 | 6 | 3.25 |
| 11 | 205 | 2.2 | 6 | 3.50 |
| 12 | 240 | 2.0 | 6 | 3.75 |

- Score: placement `10 × multiplier` of the level before any level-up the
  placement causes; cleared ring additionally
  `100 × multiplier × (3 if single-colour else 1) × combo`, combo being the
  count including this clear (1..6). Points are rounded to whole numbers.
  A joker placement scores like a placement.
- Combo: +1 per placement that clears a ring, a cleaner on a non-empty
  ring included (max 6); reset to 0 by a placement that clears nothing, a
  give-up and a timeout; unchanged by discards, mis-taps and a cleaner on
  an empty ring.
- Single-colour: all non-joker segments of the ring have one colour (a ring
  of jokers only counts as single-colour).
- Cleaner: empties the tapped ring (also an empty one); counts as a
  placement. A ring with at least one segment counts as cleared by that
  placement: combo +1 and `100 × multiplier × (3 if single-colour) ×
  combo`, where single-colour (with its returned discard and its count for
  the game-over view) needs a full ring, as for a placement. An empty ring
  scores nothing and leaves the combo unchanged.
- Joker: fills the first free slot of the tapped ring, starting at position 0
  (1 o'clock) and going clockwise.
- Timeouts, give-ups and timer: a bonus piece has the timer like any piece; a
  timeout or give-up with a bonus piece costs a life the same way.
- Position generator: the bag holds each of the six positions twice. A draw
  picks among the positions still in the bag with weight
  `1 + 0.5 × free(p)`, where `free(p)` is the number of rings whose slot `p`
  is free, and removes the drawn entry; an empty bag is refilled. In the
  forgiving start (placements < 30) positions with `free(p) = 0` get weight 0;
  if every remaining bag entry has weight 0 the bag is refilled first.
- Colour generator: the bag holds each colour of the current level twice; it
  is refilled when empty or when the level changes the number of colours.
- Bonus pieces: from placement 20 on, each spawn is a joker with
  probability 0.03 or a cleaner with 0.02, never right after a bonus piece.
- Order of one draw: bonus roll, then position, then colour, all from
  `state.rng`.

## Simulation

Bots and checks of `sim/` (decisions/simulation-role.md,
decisions/soft-goals.md). The bot parameters are assumptions, not
calibrated against real players.

- Seeds: 1 to 200 for every bot configuration. Configurations: beginner bot;
  skilled bot at dial 0, 0.25, 0.5, 0.75, 1. "Skilled bot" without a dial
  means dial 0.5.
- Thinking time per piece, drawn from the bot's own sfc32 (seeded with
  `seed ^ 0x9e3779b9`): skilled 600 ms + exponential with mean 500 ms;
  beginner 900 ms + exponential with mean 700 ms (E14). A thinking time at or
  above the remaining timer is a timeout. After a mis-tap the bot draws a new
  thinking time and halves it. The first piece (no timer) is thought about
  the same way. This one bot RNG supplies thinking times, decisions and
  errors.
- Error rate (tap on a uniformly random other ring instead of the chosen
  one): skilled 0.02, beginner 0.08, rolled for every tap, bonus pieces
  included; a wrong ring with a free slot gets the piece. Swipes have no
  error. Ties between rings go to the lowest ring index.
- Beginner bot: with probability 0.55 it takes the fullest ring with a free
  slot at the piece's position, otherwise a uniformly random ring with a
  free slot; it ignores colour. On a blockade it discards if it can, otherwise it
  gives up (swipe). Joker: random ring; cleaner: the fullest ring.
- Skilled bot with dial `d`: every ring with a free slot gets
  `value = d × sort + (1 − d) × fill`, where `sort` is 1 if the ring
  has no segment of another colour, else −1 − (number of other-colour
  segments)/6, and `fill` is the number of filled slots / 6. It discards
  instead when the best ring has `sort < 0` and the stock is greater than
  `Math.round(5 × (1 − d))` (halves round up, so 3 at dial 0.5; dial 1 discards whenever it has stock, dial 0
  never for sorting). With an empty stock it places in the best ring anyway;
  on a blockade it discards if it can, otherwise gives up. Joker: the ring
  with the most filled slots; cleaner: the fullest ring that is not
  single-colour, else the fullest ring.
- Measures per game: placements, final level, score, placement at which the
  first ring cleared (the clearing placement; a cleaner does not count) or
  none, single-colour rings, longest combo, moves
  with empty stock, moves with full stock, moves (placements, discards,
  give-ups, timeouts); the stock is counted before each move.
- Hard checks (fail the unit tests): SIM-02 to SIM-06 with the limits in
  REQUIREMENTS.md.
- Reported for the user's sign-off (SIM-07, SIM-08): per dial setting the
  median score, the median placements and the share of moves with an empty
  and with a full stock; for the skilled bot the minimum, quartiles and
  maximum of placements. The report lists the tuning values it ran with.
  The user signs it off by answering in the phase's manual check; the
  sign-off is recorded in DECISIONS.md with the date and the commit of the
  report.

## Manual test with a test person (UI-04)

The position sentence, opening "How to play": "Each piece keeps its spot —
you only choose the ring." The test person has not seen the game, reads
"How to play" once and plays one game while the user watches. Passed when the
person, in the first 20 moves, never taps the ring that lies in the
direction the piece points to more than once, and can afterwards say in
their own words that the ring is chosen and the spot stays. The user
records the result in the manual check.

## Sound

- Music: two loops from a small Web Audio sequencer, both in a
  chiptune-arcade style (square-wave arpeggios, triangle bass, noise
  percussion; no pads, no sawtooth chords), in A minor over the
  progression Am-G-F-E.
  - Menu loop: calm (about 90 bpm, a slow square arpeggio in eighths and a
    triangle bass on the beat, no percussion). It plays from the first tap
    on the start, settings, how-to-play, pause and game-over screens; it
    gives way to the game loop while a game runs and returns when one of
    those screens shows.
  - Game loop: kick on every beat, noise snare on 2 and 4, triangle bass in
    eighths, a square arpeggio over the chord in eighths. Tension rises with
    the level: tempo from 120 bpm at level 1 to 140 bpm at level 12, and
    layers added (from level 4 the triangle bass jumps between root and
    octave in sixteenths, from level 7 a second, higher square arpeggio,
    from level 10 the main arpeggio in sixteenths); no hi-hat. While less than a third of the
    timer is left, a short high square tick on every sixteenth plays on top.
  - While the page is hidden no music plays and nothing is scheduled; the
    wanted loop starts again from its first bar when the page is visible
    and the context runs.
- Effects: synthesised per event (placement, mis-tap, discard, ring clear,
  single-colour ring, life lost, game over).
- Switches (AV-13): "Music" and "Sound effects" in the "Settings" view,
  both on by default. With "Music" off no loop plays and nothing is
  scheduled; with "Sound effects" off no effect plays. The speaker button
  (mute) stays the master switch over both and does not change them.
- The audio context is created and resumed on the first tap. When the page
  is hidden the context is closed; a fresh one is created when the page is
  visible again and on the next tap if it does not run and is interrupted
  or older than about a second, keeping the mute
  setting (iOS leaves an interrupted context silent for good).
- The game sets no audio session type: on the iPhone the silent switch
  mutes the game like other web pages, and iOS stops the audio when Safari
  goes to the background. (`"playback"` kept Web Audio running in the
  background on iOS 17.5 and later, see WebKit bug 261554.)

## Settings and effects

- Settings view (AV-12): the palette choice of milestone 1 plus four
  switches, each saved in `neon-pounce:settings` at once: "Music" and
  "Sound effects" (both on by default), "Reduced effects" (follows the
  device until set) and "Vibration" (on by default). Reachable
  from the start screen and from the pause screen.
- Reduced effects (AV-06): until the player sets the switch, it follows
  `matchMedia("(prefers-reduced-motion: reduce)")` at each start. On, the
  board and the how-to-play pictures draw without glow (no shadowBlur),
  and placement flight, mis-tap ring shake, ring burst, discard flight,
  score pop-up and board shake are left out: the board shows the new state at
  once; the timer arc and the mis-tap red flash stay.
- Vibration (AV-14): through `navigator.vibrate` where it exists (Android
  Chrome; iOS Safari has none, so the switch is hidden there; desktop
  Chrome has the API and shows the switch, where it has no effect; E12). Patterns:
  mis-tap 40 ms, ring cleared 25 ms, single-colour ring [25, 50, 25] ms,
  life lost 150 ms (the last life included). Vibration follows the
  switch only, not the speaker button.
- Bigger effects (AV-15), all left out with reduced effects: a cleared ring
  flashes white and bursts its wedges outwards over 400 ms; the points of
  the cleared ring rise from its centre as "+<points>" (single-colour also
  "×3") by 40 CSS px and fade out over 700 ms; a lost life shakes the board
  by up to 6 CSS px for 250 ms. None blocks input or delays the next piece.

## References

External descriptions the project must match. Agents read the part a phase
touches here instead of relying on memory.

- Web App Manifest: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest, current, fields of the PWA shell.
- vite-plugin-pwa guide: https://vite-pwa-org.netlify.app/guide/, 2.0.0, plugin options.
- Web Audio API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API, current, `AudioContext` states including `interrupted`.
- Pointer Events: https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events, current, input handling and `touch-action`.
- GitHub Pages with Actions: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages, current; action versions in `research/stack.md` section 7.
- Playwright emulation: https://playwright.dev/docs/emulation, 1.65, device presets.

## Accounts and secrets

What the user has to provide before the implementation runs. Values never
appear here, only names.

- GitHub: login of `gh` (account `SaijSaij`, admin of the organisation `webcodingcat`, scopes `repo` and
  `workflow`), for creating the repository, pushing and the CI; GitHub
  Pages uses the workflow's own `GITHUB_TOKEN`, no secret of ours.

## Machine prerequisites

- Elevated rights (administrator, root): none.
- Node.js 26 LTS, git, `gh`.
- Playwright browsers Chromium and WebKit (`npx playwright install chromium webkit`).
- For the play sessions: the user's phone in the same network as the PC;
  `npm run dev:phone` serves the dev build in the local network. Windows
  may ask once to allow Node through the firewall (a user decision, no
  administrator rights needed for private networks).

## Repository

- Host: https://github.com/webcodingcat/neon-pounce, public
- Tool: `gh` logged in with the scopes repo and workflow
- Licence: MIT
- CI: `.github/workflows/ci.yml`, on pushes to `main` and
  `wcc/milestone-*` and on pull requests: `npm ci`, `npm run lint`,
  `npm run typecheck`, `npm test` (unit tests and simulation checks),
  `npm run build`, and `npm run e2e` with Chromium and WebKit (they need
  only a browser, so they run there as well as locally).
- Deployment: `.github/workflows/pages.yml` builds and deploys to GitHub
  Pages on every push to `main` (PWA-02); Pages source is "GitHub Actions".

## Release

- Version tag: `vX.Y.Z`; next version: `v1.0.0` for milestone 1, then a
  minor per milestone, the user confirms.
- Remote: `origin`, https://github.com/webcodingcat/neon-pounce
- Tools: `gh` logged in with the scopes repo and workflow
- Before the tag: CI green on the merge commit of `main`:
  `gh run list --branch main --workflow ci.yml --limit 1`
- The tag starts: nothing; the push of `main` already starts `pages.yml`,
  which publishes the site.
- Notes: from the message of the annotated tag, `gh release create <tag>
  --notes-from-tag`.
- Done when: `gh run list --branch main --workflow pages.yml --limit 1`
  shows success, https://webcodingcat.github.io/neon-pounce/version.json shows
  the tag's version, and the user has played a complete game with sound on
  their phone through that URL, up to game over and "Again", also offline
  (success criterion 1 of IDEA.md), and the game, added to the home screen,
  starts from there in portrait without browser bars. Installing needs
  HTTPS, which the play sessions in the local network do not have, so this
  is checked only here.

## Documentation

- D1 User documentation: "How to play" inside the game (English, numbers
  from the tuning file) for players: controls, the position sentence, all
  rules; and the section "How to play" in README.md, a short version of the
  rules for visitors of the public repository.
- D2 Developer documentation: README.md, sections "Development" and
  "Architecture", for the user and possible contributors: setup, every npm
  script, tests and e2e, the simulation and its report, tuning, build and
  deployment, a short overview of core, app and simulation.
