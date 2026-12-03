# Neon Pounce

A fast sorting puzzle for the phone in a neon-glow look with synthwave sound.

## How to play

The game is still being built; this is what the current version plays.

- Six rings sit around a centre disc. Each ring has six slots, like the
  hours of a clock face.
- A new piece appears in the centre disc. Its spot on the clock face is fixed:
  each piece keeps its spot and lands in the same slot of whichever ring you
  choose.
- You only choose the ring: tap it. A tap counts on a ring or up to 10 px
  beside its edge; taps anywhere else, the centre disc included, do nothing.
- If that slot of the ring is already taken, nothing happens and you can tap
  another ring.
- When all six slots of a ring are filled, the ring clears and is empty again.
- When the new piece fits no ring, the game is over. Tap any ring to start
  a new game.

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

### Simulation

`npm run sim` lets a bot play the real game logic without a browser: a
beginner bot that picks the fullest fitting ring a bit more than half the
time, otherwise a random fitting ring, and taps a wrong ring now and then. It
plays one game for each of the seeds 1 to 200 and stops a game after 2000
placements. The run is deterministic, prints a summary and rewrites
[sim/report.md](sim/report.md):

```text
beginner: 200 games, placements median 29.5 (min 11, max 93)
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
  placed, ring cleared, game over). All chance comes from a seeded random
  number generator stored in the state, so the same seed and the same inputs
  always give the same game. `index.ts` is its public interface.
- **App** (`src/app/`) is the browser front end. `main.ts` owns the one game
  state, `input.ts` turns pointer events on the board into core inputs (the
  ring is chosen where the finger touches down), `layout.ts` holds the board
  geometry, and `render/board.ts` draws the board on a canvas.
- **Simulation** (`sim/`) plays the core headless with bots: `bots.ts`
  defines how a bot chooses, `play.ts` plays games and suites, `report.ts`
  writes the Markdown report, and `cli.ts` is the entry point of `npm run sim`.

The app and the simulation both use only the core's public interface; the
core knows neither of them.

## License

MIT, see [LICENSE](LICENSE).
