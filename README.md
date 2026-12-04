# Neon Pounce

[![CI](https://github.com/webcodingcat/neon-pounce/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/webcodingcat/neon-pounce/actions/workflows/ci.yml)
[![Deploy](https://github.com/webcodingcat/neon-pounce/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/webcodingcat/neon-pounce/actions/workflows/pages.yml)
[![Release](https://img.shields.io/github/v/release/webcodingcat/neon-pounce)](https://github.com/webcodingcat/neon-pounce/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Play](https://img.shields.io/badge/play-in%20your%20browser-ff2fb4)](https://webcodingcat.github.io/neon-pounce/)

A fast sorting puzzle for the phone in a neon-glow look with chiptune sound.
Play it at https://webcodingcat.github.io/neon-pounce/.

<p>
  <img src="docs/screenshots/start.png" alt="Start screen" width="200">
  <img src="docs/screenshots/game.png" alt="A game in level 2" width="200">
  <img src="docs/screenshots/howtoplay.png" alt="A page of How to play" width="200">
  <img src="docs/screenshots/settings.png" alt="The settings: colour palettes and the switches Music, Sound effects, Reduced effects and Vibration" width="200">
</p>

## How to play

Each piece keeps its spot — you only choose the ring.

- Six rings sit around a centre disc. Each ring has six slots, like the
  hours of a clock face. A new piece appears in the centre disc; it lands in
  the same slot of whichever ring you choose.
- **Tap** a ring to place the piece there. A tap counts on a ring or up to
  10 px beside its edge; taps anywhere else, the centre disc included, do
  nothing.
- **Swipe** (a quick drag of 30 px or more, in any direction, starting
  anywhere on the board) to throw the piece away. That uses one discard;
  with no discards left it costs a life instead. A slow slide, or one that
  ends on the ring where your finger went down, counts as a tap on that
  ring, so slipping slightly while tapping does not throw a piece away.
- Taps and swipes in the first 100 ms after a piece appears are ignored.
- In the first 30 placements, a new piece never points at a slot that is
  taken in all six rings.

### Timer and mistakes

- Every piece after the first has a timer, shown as an arc around the centre
  disc that turns red in the last second. When it runs out, the piece is
  lost and so is a life. A lost life briefly shakes the board.
- Tapping a ring whose slot is already taken is a mis-tap: the piece stays,
  and the timer loses 0.5 s, then 1 s, then 2 s, then 4 s for every further
  mis-tap on the same piece. Mis-taps on the first piece cost nothing.
- You start with 3 lives and 3 discards; you can hold up to 5 discards. The
  game is over when the last life is gone.

### Rings, score and combo

- When all six slots of a ring are filled, the ring clears and is empty again.
  It flashes white, its pieces burst outwards, and its points rise from its
  centre as "+<points>".
- A ring of one colour is a single-colour ring: it scores triple and returns
  one discard (up to 5).
- A placement scores 10 points, a cleared ring 100 points times the combo,
  both times the level multiplier.
- The combo counts moves in a row that clear a ring, up to 6; a cleaner on
  a ring with pieces counts as such a move. A placement that clears nothing,
  a give-up swipe and a timeout reset it; discards, mis-taps and a cleaner on
  an empty ring leave it as it is.

### Joker and cleaner

From placement 20 on, a new piece is sometimes a bonus piece instead: a joker
in 3 % of cases, a cleaner in 2 %, never two bonus pieces in a row. A bonus
piece has a timer like any other piece.

- The **joker** shows as a white star. Tap any ring: it lands in the first
  free slot, starting at 1 o'clock and going clockwise, and scores like a
  placement. In the ring it shows as a white slot with a star and counts as
  any colour, so it never spoils a single-colour ring.
- The **cleaner** shows as a white circle with a diagonal line. Tap any ring
  to empty it. It counts as a placement for the level. A ring with pieces
  scores like a cleared ring and raises the combo, without the points for a
  placement; an empty ring scores nothing and leaves the combo as it is.

### Levels

The level rises with the number of placements. Each level shortens the timer,
may bring more colours and raises the multiplier:

| From placement | Timer | Colours | Multiplier |
| -------------: | ----: | ------: | ---------: |
|              0 | 4.5 s |       2 |       1.00 |
|              8 | 4.3 s |       2 |       1.25 |
|             18 | 4.1 s |       3 |       1.50 |
|             40 | 4.0 s |       3 |       1.75 |
|             55 | 3.9 s |       4 |       2.00 |
|             75 | 3.6 s |       4 |       2.25 |
|             95 | 3.3 s |       5 |       2.50 |
|            120 | 3.0 s |       5 |       2.75 |
|            145 | 2.7 s |       6 |       3.00 |
|            175 | 2.4 s |       6 |       3.25 |
|            205 | 2.2 s |       6 |       3.50 |
|            240 | 2.0 s |       6 |       3.75 |

Points use the multiplier of the level before a level-up the placement causes.

### Start and game over

The start screen shows your best score; "Play" starts a game, "How to play"
shows the rules in short and "Settings" lets you pick the colours of the
pieces and turn music, sound effects, reduced effects and vibration on or off. At game over you see your score, your best score
(with "New best!" when you beat it), the level reached, your single-colour
rings and your longest combo. "Again" starts a new game, "Menu" goes back to
the start screen. The best score is kept in the browser on your device.

### Settings

"Settings" opens from the start screen and from the pause screen. Every
change applies at once and the view stays open; "Back" returns to the screen
you came from. Opened from the pause screen, the board stays hidden until you
resume. Your choices are kept in the browser on your device.

- **Colours** offers three colour sets for the pieces, each shown as a small
  board preview: **Arcade** (the default), **Candy** and **Signal** (a set
  without green). Tap one to use it; it is marked with a white outline. The
  choice also colours the pictures in "How to play".
- **Music** and **Sound effects** are switches, both on by default. With
  "Music" off no tune plays; with "Sound effects" off no effect sounds. The
  speaker button stays the master switch: muted, nothing plays, whatever the
  two switches say, and muting does not change them.
- **Reduced effects** draws the game without glow and without moving effects:
  no flight of a placed piece, no ring shaking at a mis-tap, no burst of a
  cleared ring, no flight of a thrown-away piece, no rising points and no
  board shake; the board shows the new state at once. The timer arc and the
  red flash of a mis-tap stay. The pictures in "How to play" and the colour
  previews lose their glow too. Until you touch the switch, it follows your
  device's "reduce motion" setting; once you set it, your choice is kept.
- **Vibration**, on by default, lets the phone vibrate at a mis-tap, a
  cleared ring, a single-colour ring and a lost life. It shows only where the
  browser can vibrate (not on an iPhone) and follows only this switch, not
  the speaker button.

### Pause and saving

- The pause button (two bars, next to the speaker button above the board)
  stops the timer and hides the board. The pause screen offers "Resume",
  "How to play", "Settings", "New game" and "Menu". "New game" drops the paused game at
  once and starts a new one; "Menu" drops it and returns to the start screen.
  Either way the dropped game's score does not count as a best score.
- When you switch to another app or tab, a running game pauses the same way
  and stays paused when you come back.
- The running game is saved in the browser after every move. After a reload,
  or when the browser closed the tab in the background, the game comes back
  on the pause screen in exactly the state it had; the piece keeps the time
  it had left. A save the game cannot read is dropped, and the start screen
  appears.
- "How to play" inside the game is a set of eight short pages, each a
  picture in the game's look above a few lines: the position sentence "Each
  piece keeps its spot — you only choose the ring.", placing, mis-taps and
  the timer, discards, clearing rings, the joker, the cleaner, and levels.
  "Next" (or a horizontal swipe to the left) turns the page, "Back" (or a
  swipe to the right) goes back; "Back" on the first page and "Done" on the
  last return to the start or the pause screen. It always opens on the
  first page.

### Offline and home screen

After the first visit the game loads and plays without a network
connection. It can be added to the home screen, where it starts as "Neon
Pounce" in portrait without browser bars. A new version is loaded at the
next start after all windows of the game were closed; a running game is never
reloaded.

### Sound

- The music is chiptune arcade style. A calm menu tune plays on the start
  screen, in "Settings", in "How to play", on the pause screen and on the game
  over screen. While a game runs, the game music takes over: it gets faster
  as the level rises, adds more layers at higher levels, and a driving tick
  joins while less than a third of the level's time for a piece is left.
  "Resume", "New game" and "Again" start the game music from its beginning.
- Placing a piece, a mis-tap, throwing a piece away, a cleared ring, a
  single-colour ring, a lost life and the game over each have their own
  sound. The clear sound rises with the combo.
- Browsers only allow sound after you touch the page, so the sound starts
  with your first tap anywhere on the page. While the game is in the
  background no music plays; a running game pauses. When you come back, the
  menu tune starts again on the pause screen, on an iPhone at the latest
  with your next tap.
- The speaker button on the start screen and at the right end of the bar
  above the board mutes music and effects at once; it shows crossed out
  while muted. The setting is kept in the browser on your device. Music and
  effects can also be turned off one by one in "Settings".
- On an iPhone the ring/silent switch mutes the game like any other web
  page.

## Prerequisites and setup

You need:

- Node.js 26 LTS (26.13 or newer) with npm
- git
- the GitHub CLI `gh`, logged in, only if you want to push or publish

Set up a fresh checkout:

```sh
npm ci
npx playwright install chromium webkit
```

The second command downloads the browsers for the end-to-end tests.

Check that everything works:

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run e2e
```

## Development

### Scripts

| Command             | What it does                                                                |
| ------------------- | --------------------------------------------------------------------------- |
| `npm run dev`       | Starts the Vite dev server at http://localhost:5173/neon-pounce/            |
| `npm run dev:phone` | The same, also reachable from other devices in your network (`vite --host`) |
| `npm run build`     | Builds the site into `dist/`                                                |
| `npm run preview`   | Serves the built `dist/` at http://localhost:4173/neon-pounce/              |
| `npm run lint`      | Checks formatting and lint rules with Biome                                 |
| `npm run format`    | Fixes formatting with Biome                                                 |
| `npm run typecheck` | Type-checks the whole project with `tsc --noEmit`                           |
| `npm test`          | Runs the unit tests, the simulation tests included, with Vitest             |
| `npm run e2e`       | Runs the end-to-end tests with Playwright                                   |
| `npm run sim`       | Plays the simulation and rewrites `sim/report.md`                           |

To play on your phone, start `npm run dev:phone`, then open one of the
"Network" addresses it prints on a phone in the same network:

```text
  ➜  Local:   http://localhost:5173/neon-pounce/
  ➜  Network: http://<your-ip>:5173/neon-pounce/
```

### Tests

Unit tests sit next to the code they test (`*.test.ts`). Run one directory,
one file or tests by name:

```sh
npx vitest run src/core
npx vitest run sim/sim.test.ts
npx vitest run -t "<pattern>"
```

End-to-end tests live in `e2e/`. `npm run e2e` builds the app, serves it on
port 4173 and drives Chromium with a Pixel 7 profile. Tests tagged `@webkit`
also run on WebKit with an iPhone 13 profile, tests tagged `@desktop` also in
desktop Chromium. Each test may take 30 s, the whole run 10 min. Filter by
test name or run one project:

```sh
npm run e2e -- -g "<regexp>"
npm run e2e -- --project mobile-chromium
```

`e2e/layout.spec.ts` checks the board layout on several screen sizes.
`e2e/game.spec.ts` plays real games: taps and swipes by touch and mouse, the
HUD, the game over screen and the best score across a reload. Its tests are
named after the requirement they prove (`MOVE_11`, `UI_01`, ...).
`e2e/sound.spec.ts` checks the mute button (it silences the sound at once
and is remembered across a reload) and the "Music" and "Sound effects"
switches: with music off no music voice starts while effects still play,
with effects off no effect voice starts while music still plays, and muting
leaves both switches as they are. The sound is read through a test-side
probe (`e2e/audio-probe.ts`) that records the last audio node before the
speakers and counts the music and effect voices that start; the app has no
test hook. These audio checks run only in mobile-chromium, because
Playwright's WebKit on Windows has no Web Audio; WebKit checks only the
remembered button state.
`e2e/save.spec.ts` checks pausing by the button and in the background, and
the restore after a reload and after a discarded tab; `e2e/howtoplay.spec.ts`
opens "How to play" from the start and the pause screen and turns its pages;
`e2e/pause.spec.ts` leaves a game through "Menu"; `e2e/settings.spec.ts`
opens "Settings" from the start and the pause screen, chooses a palette and
checks the board's colours, and checks that the palette, the two sound
switches and "Reduced effects" are kept across a reload;
`e2e/effects.spec.ts` checks "Reduced effects": the glow beside the centre
disc is read from the canvas pixels (`e2e/pixels.ts`), with the switch on and
off and with the browser asking for reduced motion before the switch was
set, and the piece flight, the board shake and the score pop-up disappear
with the switch on;
`e2e/offline.spec.ts` waits for the service worker, switches the browser
offline, reloads and plays a move.

Two unit tests cover the effects without a browser:
`src/app/render/animations.test.ts` checks which animations an event starts
with and without reduced effects, and `src/app/haptics.test.ts` checks the
vibration patterns, which one wins when a move has several events, and that
nothing vibrates when the switch is off or the browser cannot vibrate.

The end-to-end tests use the harness in `e2e/harness.ts`. It fixes the game seed by replacing
`crypto.getRandomValues`, pauses the page clock and advances it frame by frame
in 50 ms steps, and plays the same seed with the rules core in Node as a
mirror. The mirror tells a test where to tap and what the HUD must show; a
small search over the mirror finds move sequences that reach a goal, such as
two clears in a row.

For the page lifecycle the harness overrides `document.visibilityState` and
sends `visibilitychange` (`setHidden`, `game.hide()`, `game.show()`), as
Playwright has no real background tab. A discarded tab is stood in for by
`game.discardAndReopen()`: the page, opened with `{ discardable: true }`,
blocks its own lifecycle events, is closed, and the app is opened again in a
new page of the same browser context. `game.waitForServiceWorker()` waits until
the service worker controls the page.

### Simulation

`npm run sim` lets bots play the real game logic without a browser, one game
for each of the seeds 1 to 200 per bot setting, and rewrites
[sim/report.md](sim/report.md). The run is deterministic:

```text
beginner: 200 games, placements median 121 (min 44, max 184)
skilled: 200 games, placements median 230 (min 106, max 337)
skilled: 200 games, placements median 223.5 (min 120, max 322)
skilled: 200 games, placements median 224 (min 120, max 327)
skilled: 200 games, placements median 214.5 (min 67, max 308)
skilled: 200 games, placements median 186 (min 81, max 325)
SIM-02: pass (median placements 224 (skilled, dial 0.5), limit 150 to 300)
SIM-03: pass (median level 8 (beginner), limit at least 7)
SIM-04: pass (median first clear 14, 12.5 % later than 20 or never (beginner), limit median at most 15, 5.0 % to 25.0 % late)
SIM-05: pass (best median score 17855.5 at dial 0.5, limit best at dial 0.25, 0.5, 0.75)
SIM-06: pass (skilled (dial 0.5) wins 200 of 200 seeds (100.0 %), limit at least 90.0 %)
Report written to sim/report.md
```

The skilled lines are the dial settings 0, 0.25, 0.5, 0.75 and 1, in this
order. The command exits with code 1 when a check fails.

**Bots.** Both bots think before every piece: the beginner 900 ms plus a
random extra of 700 ms on average, the skilled bot 600 ms plus 500 ms on
average. A thinking time that reaches the end of the timer is a timeout.
After a mis-tap the bot thinks again for half a new thinking time. Each tap
goes to a random other ring now and then (beginner 8 %, skilled 2 %).

- The **beginner** ignores colours. It takes the fullest ring where the piece
  fits a bit more than half the time, otherwise a random one; a joker goes to
  a random ring, a cleaner to the fullest ring.
- The **skilled** bot weighs sorting colours against filling rings with a
  dial from 0 (only filling) to 1 (only sorting); "skilled" alone means
  dial 0.5. When its best ring would mix colours, it swipes the piece away
  instead if it has enough discards left, the more readily the higher the
  dial. A joker goes to the fullest ring, a cleaner to the fullest mixed ring.
- With no fitting ring, both bots swipe: a discard while they have one, a
  give-up otherwise.

The bot parameters are assumptions, not measured on real players. They live
at the top of `sim/bots.ts`; the seeds, the dial settings and the game limit
of 2000 placements are in `sim/types.ts`.

**Checks.** `sim/checks.ts` turns the games into five balance checks, and
`npm test` fails when one of them fails (`sim/checks.test.ts`, tests `SIM_02`
to `SIM_06`):

- SIM-02: the skilled bot at dial 0.5 lasts 150 to 300 placements in the
  median.
- SIM-03: the beginner reaches level 7 or higher in the median.
- SIM-04: the beginner clears its first ring by placement 15 in the median,
  and 5 to 25 % of its games clear it later than placement 20 or never.
- SIM-05: the best median score of the five dial settings is at 0.25, 0.5
  or 0.75.
- SIM-06: the skilled bot at dial 0.5 scores more than the beginner on at
  least 90 % of the seeds; a tie is no win.

**Report.** `sim/report.md` has one section per bot setting (median score
and placements, the share of moves made with an empty and with a full discard
stock, rings cleared; the beginner's first clear; the skilled bot's
placements as minimum, quartiles and maximum), the table of the checks and
every tuning value of the run. The discard-stock shares and the spread of
the game length have no automatic limit; the maintainer reviews them in the
report. Commit the report together with any change to the rules or the
tuning.

### Tuning

Every number of the game (lives, timers, levels, points, chances, the swipe
distance) lives in [src/core/tuning.ts](src/core/tuning.ts); the rules code
reads them from there. After a change, run `npm run sim` and compare the
report.

### Build and deployment

`npm run build` writes the site to `dist/`, including `dist/version.json`
with the version from `package.json`:

```text
{"version":"0.0.0"}
```

The site is built for the path `/neon-pounce/`; set the environment variable
`BASE_PATH` to build for another path.

The build is a progressive web app (vite-plugin-pwa, configured in
[vite.config.ts](vite.config.ts)). It writes the manifest
`dist/manifest.webmanifest` (name "Neon Pounce", standalone, portrait, the
dark violet `#0b0618` as theme and background colour) and a service worker
`dist/sw.js` that precaches the app, so it runs offline after the first
visit. A new version waits until every window of the game is closed; there is
no update prompt. The icons live in [public/](public): `favicon.svg` is the
source, the PNG files (`pwa-192x192.png`, `pwa-512x512.png`,
`maskable-icon-512x512.png`, `apple-touch-icon-180x180.png`) are rendered
from it and committed.

`NO_SW=1 npm run build` builds without registering a service worker, for
packaging the app elsewhere; its `sw.js` only removes a service worker that
an earlier build installed.

Two GitHub Actions workflows run on GitHub:

- [ci.yml](.github/workflows/ci.yml) runs lint, type check, unit tests, build
  and end-to-end tests on pushes to `main` and `wcc/milestone-*` and on pull
  requests.
- [pages.yml](.github/workflows/pages.yml) builds the site on every push to
  `main` and publishes `dist/` to the repository's GitHub Pages site.

## Architecture

The code has three parts:

- **Core** (`src/core/`) holds the rules as a pure state machine without
  browser access. `newGame(seed)` creates a game state, and
  `step(state, input)` returns the next state and a list of events (piece
  placed, mis-tap, discard, ring cleared, life lost, level up, game over).
  Inputs are taps, swipes, ticks, pause and resume (while paused, everything
  else is ignored and the timer stands still); a tick carries the elapsed
  milliseconds, so the core has no clock of its own. All chance comes from a seeded random
  number generator stored in the state, so the same seed and the same inputs
  always give the same game. `game.ts` handles the inputs, `turn.ts` the end
  of a move (life loss, level, next piece), `draw.ts` the next piece (bonus
  roll, then a weighted draw from the position bag, then the colour bag; the
  bags are part of the state), `score.ts` points, combo and levels.
  `index.ts` is its public interface.
- **App** (`src/app/`) is the browser front end. `main.ts` owns the one game
  state, saves it after every move, pauses it through the pause button and
  when the page is hidden or unloaded, restores a saved game paused at boot,
  and runs the frame loop: every animation frame it sends a tick with
  the time since the last frame (at most 100 ms, so a stalled tab cannot
  drain the timer at once) and redraws. `input.ts` turns pointer events on
  the board into taps and swipes (the ring of a tap is chosen where the
  finger touches down; the pointer is captured, so a swipe released outside
  the board still counts; a swipe also passes its direction, so the piece
  flies off that way), and `layout.ts` holds the board geometry.
  `render/board.ts` draws the board, the joker and cleaner symbols and the
  timer arc on a canvas at most at twice the screen's pixel density. The
  glow comes from sprites (`render/sprites.ts`): every glowing shape is drawn
  once per layout with a blur on its own small canvas and only copied in
  each frame, in the chosen colour set: `render/palettes.ts` holds the three
  palettes (six colours each, indexed by the core's colour number), and
  `setPalette` in `render/board.ts` switches them, rebuilding the sprites.
  `setReducedEffects` there switches to sprites built without blur and drops
  the glow of the timer arc.
  `render/pictures.ts` draws the still pictures of "How to play" with the
  same sprites. `render/animations.ts` turns the events of a step into short
  animations (piece flight, mis-tap shake, a white flash and burst of a
  cleared ring, a rising score pop-up, fly-off, centre flash, and a board
  shake that `drawBoard` applies as an offset); they never change the state
  or delay input, and the frame loop keeps drawing while one runs. With
  reduced effects only the red flashes of a mis-tap and of a lost piece are
  kept. `haptics.ts` vibrates through `navigator.vibrate` where the browser
  has it, one pattern per move, chosen from the move's events. `audio/index.ts` is the only audio entry
  point: it creates the Web Audio context on the first tap anywhere on the
  page, plays one sound effect per event (`audio/effects.ts`), runs the music
  (`audio/music.ts`, a scheduler on the audio clock with two chiptune loops
  of square and triangle oscillators and noise: a calm menu loop and a game
  loop whose tempo and layers follow the level, plus an urgent tick), stops
  the music and closes the audio context while the page is hidden (a fresh
  one is built when it is visible again), turns music and effects off
  separately for the settings, and
  mutes through one master volume before the speakers. Without
  Web Audio the game stays silent and never fails. The screens in
  `screens/` are plain DOM over the canvas: `start.ts`, `hud.ts`
  (score, combo, level, lives, discards, pause and mute buttons), `pause.ts`,
  `settings.ts` (the palette choice with its previews and the switches
  "Music", "Sound effects", "Reduced effects" and, where the browser can
  vibrate, "Vibration"), `howtoplay.ts` (the
  pages of "How to play"; their text is built from the tuning file, so it
  follows every tuning change) and `gameover.ts`; `dom.ts` builds the shared
  buttons and switches, the pause and mute buttons included. `storage.ts` keeps the best
  score in `localStorage` under `neon-pounce:best` as
  `{"format":1,"score":...}`, the settings under `neon-pounce:settings` as
  `{"format":1,"muted":...,"palette":...,"music":...,"effects":...,"reducedEffects":...,"vibration":...}`
  (everything but `muted` is optional and written only once set; a missing or
  invalid `palette` reads as `"arcade"`, a missing or invalid `music`,
  `effects` or `vibration` as on, and a missing `reducedEffects` follows the
  device's reduced-motion setting, read at each start and not saved), and the
  running game
  under `neon-pounce:save` as the core's game state in JSON (it carries its own
  `format` field). It drops a stored value it cannot read, a save after a full
  check of every field; when storage fails, the game plays on without saving.
- **Simulation** (`sim/`) plays the core headless with bots: `bots.ts`
  defines how a bot chooses and how long it thinks, `play.ts` plays games and
  the suite of all bot settings, `checks.ts` evaluates the balance checks,
  `report.ts` writes the Markdown report, and `cli.ts` is the entry point of
  `npm run sim`.

The app and the simulation both use only the core's public interface; the
core knows neither of them.

## License

MIT, see [LICENSE](LICENSE).
