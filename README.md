# Neon Pounce

A fast sorting puzzle for the phone in a neon-glow look with synthwave sound.

## How to play

The game is still being built; this is what the current version plays.

Each piece keeps its spot — you only choose the ring.

- Six rings sit around a centre disc. Each ring has six slots, like the
  hours of a clock face. A new piece appears in the centre disc; it lands in
  the same slot of whichever ring you choose.
- **Tap** a ring to place the piece there. A tap counts on a ring or up to
  10 px beside its edge; taps anywhere else, the centre disc included, do
  nothing.
- **Swipe** (a drag of 30 px or more, in any direction, starting anywhere on
  the board) to throw the piece away. That uses one discard; with no discards
  left it costs a life instead.
- Taps and swipes in the first 100 ms after a piece appears are ignored.

### Timer and mistakes

- Every piece after the first has a timer, shown as an arc around the centre
  disc that turns red in the last second. When it runs out, the piece is
  lost and so is a life.
- Tapping a ring whose slot is already taken is a mis-tap: the piece stays,
  and the timer loses 0.5 s, then 1 s, then 2 s, then 4 s for every further
  mis-tap on the same piece. Mis-taps on the first piece cost nothing.
- You start with 3 lives and 3 discards; you can hold up to 5 discards. The
  game is over when the last life is gone.

### Rings, score and combo

- When all six slots of a ring are filled, the ring clears and is empty again.
- A ring of one colour is a single-colour ring: it scores triple and returns
  one discard (up to 5).
- A placement scores 10 points, a cleared ring 100 points times the combo,
  both times the level multiplier.
- The combo counts placements in a row that clear a ring, up to 6. A
  placement that clears nothing, a give-up swipe and a timeout reset it;
  discards and mis-taps leave it as it is.

### Levels

The level rises with the number of placements. Each level shortens the timer,
may bring more colours and raises the multiplier:

| From placement | Timer | Colours | Multiplier |
| -------------: | ----: | ------: | ---------: |
|              0 | 5.5 s |       2 |       1.00 |
|             12 | 5.0 s |       2 |       1.25 |
|             25 | 4.6 s |       3 |       1.50 |
|             40 | 4.2 s |       3 |       1.75 |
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

The start screen shows your best score; "Play" starts a game. At game over
you see your score, your best score (with "New best!" when you beat it), the
level reached, your single-colour rings and your longest combo. "Again" starts
a new game, "Menu" goes back to the start screen. The best score is kept in
the browser on your device.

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

They use the harness in `e2e/harness.ts`. It fixes the game seed by replacing
`crypto.getRandomValues`, pauses the page clock and advances it frame by frame
in 50 ms steps, and plays the same seed with the rules core in Node as a
mirror. The mirror tells a test where to tap and what the HUD must show; a
small search over the mirror finds move sequences that reach a goal, such as
two clears in a row.

### Simulation

`npm run sim` lets a bot play the real game logic without a browser: a
beginner bot that picks the fullest fitting ring a bit more than half the
time, otherwise a random fitting ring, swipes when no ring fits, and taps a
wrong ring now and then. The bot acts as soon as the input grace has passed,
so its games end by losing lives through swipes, not through the timer. It
plays one game for each of the seeds 1 to 200 and stops a game after 2000
placements. The run is deterministic, prints a summary and rewrites
[sim/report.md](sim/report.md):

```text
beginner: 200 games, placements median 55.5 (min 18, max 168)
Report written to sim/report.md
```

The report lists placements per game, rings cleared, when the first ring
clears, and all tuning values of the run. Commit it together with any change
to the rules or the tuning.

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
  Inputs are taps, swipes and ticks; a tick carries the elapsed milliseconds,
  so the core has no clock of its own. All chance comes from a seeded random
  number generator stored in the state, so the same seed and the same inputs
  always give the same game. `game.ts` handles the inputs, `turn.ts` the end
  of a move (life loss, level, next piece), `score.ts` points, combo and
  levels. `index.ts` is its public interface.
- **App** (`src/app/`) is the browser front end. `main.ts` owns the one game
  state and runs the frame loop: every animation frame it sends a tick with
  the time since the last frame (at most 100 ms, so a stalled tab cannot
  drain the timer at once) and redraws. `input.ts` turns pointer events on
  the board into taps and swipes (the ring of a tap is chosen where the
  finger touches down; the pointer is captured, so a swipe released outside
  the board still counts), `layout.ts` holds the board geometry, and
  `render/board.ts` draws the board and the timer arc on a canvas. The
  screens in `screens/` are plain DOM over the canvas: `start.ts`, `hud.ts`
  (score, combo, level, lives, discards) and `gameover.ts`. `storage.ts`
  keeps the best score in `localStorage` under `neon-pounce:best` as
  `{"format":1,"score":...}` and drops a stored value it cannot read.
- **Simulation** (`sim/`) plays the core headless with bots: `bots.ts`
  defines how a bot chooses, `play.ts` plays games and suites, `report.ts`
  writes the Markdown report, and `cli.ts` is the entry point of `npm run sim`.

The app and the simulation both use only the core's public interface; the
core knows neither of them.

## License

MIT, see [LICENSE](LICENSE).
