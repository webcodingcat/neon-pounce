# ARCHITECTURE: Neon Pounce

<!-- What other components build on: components, interfaces and their
     meaning, data schema, formats, flows. How a component works inside
     (timeouts, step orders, retries, workarounds) goes into code comments.
     Every phase reads this file. -->

## Overview

Neon Pounce is a static single-page web app. A pure, deterministic rules core
(`src/core`) holds the whole game: state, rules, position and colour
generator, levels and scoring, driven only by inputs (tap, swipe, elapsed
time, pause). The browser app (`src/app`) feeds it real pointer input and
frame time, draws the board on a canvas, shows screens and the HUD as DOM,
plays sound from the core's events and saves the state to `localStorage`
after every input that changes it. The simulation (`sim/`) feeds the same core
with bot decisions and virtual time and checks the balance goals. All
tunable numbers live in one tuning file read by core, app texts and
simulation alike.

```
            tuning.ts
               |
   +------- src/core (pure TS, no DOM) -------+
   |                                           |
src/app (browser)                       sim/ (Node)
 input -> core.step -> state + events    bots -> core.step (virtual time)
 render (canvas), screens/HUD (DOM)      checks + report
 audio, storage, PWA shell
```

## Components

### Tuning (`src/core/tuning.ts`)

- Purpose: every number of the game in one typed constant, so the user can
  tune after a play session without touching rules code.
- Interface: `export const TUNING: Tuning` with the starting values of
  SPEC.md "Game rules in numbers":

```ts
interface LevelRow { fromPlacement: number; timerMs: number; colours: number; multiplier: number; }
interface Tuning {
  lives: number;                     // 3
  discardsStart: number;             // 3
  discardsMax: number;               // 5
  mistapPenaltiesMs: number[];       // [500, 1000, 2000, 4000]; the last repeats
  graceMs: number;                   // 100
  levels: LevelRow[];                // 12 rows, index 0 = level 1
  placementPoints: number;           // 10
  clearPoints: number;               // 100
  singleColourFactor: number;        // 3
  comboMax: number;                  // 6
  positionCopies: number;            // 2 per position in the bag
  positionFreeWeight: number;        // 0.5: weight = 1 + 0.5 × free rings
  forgivingPlacements: number;       // 30
  colourCopies: number;              // 2 per colour in the bag
  bonusFromPlacement: number;        // 20
  jokerChance: number;               // 0.03
  cleanerChance: number;             // 0.02
  swipeMinPx: number;                // 30 (CSS px)
  swipeMinSpeed: number;             // 0.3 (CSS px per ms, average from pointer down to up)
  tapTolerancePx: number;            // 10 (CSS px) around a ring's circle that still counts as a tap on it
}
```

  `newGame` takes an optional `Tuning` so tests and the simulation can pass
  variants. Rules code never contains a literal game number.
- Depends on: nothing.

### Rules core (`src/core`)

- Purpose: the complete game as a pure state machine; the same code runs in
  the browser and in Node.
- Interface (`src/core/index.ts`):

```ts
type Position = 0 | 1 | 2 | 3 | 4 | 5;   // slot: 0 = 1 o'clock, clockwise in 2-hour steps (1,3,5,7,9,11)
type RingIndex = 0 | 1 | 2 | 3 | 4 | 5;  // ring: 0 = 2 o'clock, clockwise (2,4,6,8,10,12)
type Colour = 0 | 1 | 2 | 3 | 4 | 5;     // index into the palette of UI-SPEC.md; level n uses colours 0..k-1

type Piece =
  | { kind: "segment"; position: Position; colour: Colour }
  | { kind: "joker" }
  | { kind: "cleaner" };

type Slot = null | { kind: "segment"; colour: Colour } | { kind: "joker" };

interface GameState {
  format: 1;                    // save format version, see "Save format"
  seed: number;                 // uint32 the game was started with
  rng: [number, number, number, number]; // sfc32 state, advanced by draws only
  rings: Slot[][];              // [ring][position], 6 x 6
  current: Piece;
  timerMs: number | null;       // remaining time of `current`; null = no timer (first segment)
  spawnAgeMs: number;           // time since `current` appeared (100 ms input grace)
  mistaps: number;              // mis-taps on `current`
  lives: number;
  discards: number;
  placements: number;           // placements so far (taps that landed a piece, cleaner included)
  level: number;                // 1..12
  score: number;
  combo: number;                // current combo, 0..6
  longestCombo: number;
  singleColourRings: number;
  positionBag: Position[];      // remaining entries of the position bag
  colourBag: Colour[];          // remaining entries of the colour bag
  lastWasBonus: boolean;
  status: GameStatus;           // type GameStatus = "playing" | "paused" | "over" (exported)
}

type Input =
  | { type: "tap"; ring: RingIndex }
  | { type: "swipe" }
  | { type: "tick"; ms: number }    // elapsed time while playing; ignored when paused or over
  | { type: "pause" }
  | { type: "resume" };
// pause: playing -> paused, emits "paused"; resume: paused -> playing, emits
// "resumed"; while paused every other input is ignored; in any other status
// both change nothing; timer, spawn age and mis-tap count stay as they are.

type GameEvent =
  | { type: "spawned"; piece: Piece }
  | { type: "placed"; ring: RingIndex; position: Position; points: number }  // segment or joker (position = slot filled)
  | { type: "cleaned"; ring: RingIndex }                                     // cleaner used; no "placed" event
  | { type: "mistap"; ring: RingIndex; penaltyMs: number }
  | { type: "discarded" }
  | { type: "gaveUp" }                       // swipe with empty stock
  | { type: "timeout" }
  | { type: "ringCleared"; ring: RingIndex; singleColour: boolean; byCleaner: boolean; combo: number; points: number }
  | { type: "discardReturned" }
  | { type: "lifeLost"; livesLeft: number }
  | { type: "levelUp"; level: number }
  | { type: "paused" } | { type: "resumed" }
  | { type: "gameOver" };

function newGame(seed: number, tuning?: Tuning): GameState;  // status "playing", first piece spawned, timerMs null
function step(state: GameState, input: Input, tuning?: Tuning): { state: GameState; events: GameEvent[] };
function isSingleColour(ring: Slot[]): boolean;

// src/core/rng.ts: sfc32, the only source of chance
type RngState = [number, number, number, number];
interface Rng { next(): number; /* uniform [0, 1) */ int(n: number): number; /* 0..n-1 */ state(): RngState; }
function createRng(seed: number): Rng;
function rngFromState(s: RngState): Rng;

// src/core/turn.ts, exported from src/core/index.ts
function levelInfo(level: number, tuning?: Tuning): { timerMs: number; colours: number; multiplier: number };
```

  `step` never mutates its argument and never reads a clock or `Math.random`;
  all chance comes from `state.rng`. The state is plain JSON (no classes,
  no `undefined`), so it is saved and compared as is. Inputs in the first
  `graceMs` after a spawn, and taps or swipes while not `playing`, return the
  state unchanged with no events. A mis-tap on the first piece (no timer)
  counts as a mis-tap and emits `mistap` with `penaltyMs` 0.
- Depends on: Tuning.

### Layout and gestures (`src/app/layout.ts`, `src/app/gesture.ts`)

- Purpose: the pure geometry between screen pixels and the core: where rings
  and slots are drawn, which ring a point hits, whether a pointer movement is
  a tap or a swipe.
- Interface:

```ts
interface Point { x: number; y: number; }
interface Layout { cx: number; cy: number; size: number; centreRadius: number; ringRadius: number; ringDistance: number; }
const HUD_HEIGHT_PX = 48; const BOARD_MARGIN_PX = 96;
function computeLayout(width: number, height: number): Layout;          // area below the HUD in CSS pixels; size = min(width, height - BOARD_MARGIN_PX)
function ringCentre(l: Layout, ring: RingIndex): { x: number; y: number };
function slotAngle(position: Position): number;                         // radians, 0 = 12 o'clock, clockwise (1 o'clock = 30°)
function ringAt(l: Layout, x: number, y: number, tuning?: Tuning): RingIndex | null; // inside the ring's circle or within tapTolerancePx of its edge, nearer ring centre wins; null elsewhere
interface Gesture { down: Point; up: Point; durationMs: number; sameRing: boolean } // sameRing: down and up on the same ring by ringAt
function classifyGesture(g: Gesture, tuning?: Tuning): "tap" | "swipe";
```

- Depends on: core types, Tuning.

### Browser app (`src/app`)

- Purpose: the playable game in the phone browser.
- Parts and their interfaces:
  - `main.ts`: boots the app, loads settings, best score and save, owns the
    single `GameState` and the frame loop (`requestAnimationFrame`), feeds
    `tick` with the frame delta (capped at 100 ms per frame) and routes
    events to renderer, screens, audio and storage.
  - `index.html`: root `#app`, the 48 px strip `#hud` and `#board` holding
    `canvas#board-canvas`, and `#overlay` after `#app` as the root of the
    full-screen views; the e2e tests find the board canvas there.
  - `input.ts`: Pointer Events on the board canvas; pointer down/up through
    `classifyGesture` and `ringAt` into `tap`/`swipe` inputs. Mouse and touch
    go through the same code; pointer capture on pointerdown keeps a swipe
    released outside the canvas. The callback is
    `onInput(input, swipe?: { dx, dy })`; the swipe vector only sets the
    direction of the discard animation, the core's `Input` is unchanged.
  - `render/`: draws the board, the current piece, the timer arc and the
    animations on one `<canvas>` (see SPEC.md "Stack"). It reads the state
    and the events of the last step; it never changes the state. Animations
    (flight into the slot, ring clear) are cosmetic and never delay the next
    piece. `resizeCanvas` caps the pixel ratio at 2;
    `drawBoard(canvas, layout, state, anims, now)` draws with the animation
    list and the frame time; `render/sprites.ts` `buildSprites` makes the glow
    sprites once per layout and palette (shadowBlur on a normal canvas, no
    `ctx.filter`); `render/palettes.ts` holds the three palettes of
    UI-SPEC.md as `PALETTES: Record<PaletteId, readonly string[]>` with
    `type PaletteId = "arcade" | "candy" | "signal"` and
    `DEFAULT_PALETTE = "arcade"`, plus `PALETTE_IDS`, `PALETTE_NAMES` and
    `isPaletteId`; `buildSprites(layout, dpr, palette, withGlow = true)` takes
    the palette (`Sprites.glow` tells whether it was built with glow) and
    `board.ts` `setPalette(id)` selects it, its sprite cache keyed on size,
    pixel ratio, palette and glow;
    `render/animations.ts` `createAnimations` offers
    `push(events, before, now, swipe?)`, `active`, `draw`, `clear`.
    Milestone 2: `board.ts` `setReducedEffects(on)` switches to sprites
    without glow and drops the timer-arc glow; `Animations.setReduced(on)`
    makes `push` keep only the mis-tap red flash and the red centre flash of
    a lost piece (`main.ts` calls both). The score pop-up and the board shake
    are animations of the same list, fed by `ringCleared` (its `points`) and
    `lifeLost`; `Animations.offset(now)` gives the shake, which `drawBoard`
    applies by drawing with a layout whose centre is moved.
  - `screens/`: DOM views from UI-SPEC.md (start, settings, HUD, pause, how
    to play, game over) over the canvas. The HUD values carry `data-testid`
    attributes (`score`, `level`, `lives`, `discards`, `combo`, `best`,
    `final-score`, `final-level`, `final-single-colour`, `final-combo`);
    the e2e tests read them; each holds the bare number, and only the
    visible view is in the DOM. "How to play" takes its numbers from `TUNING`.
  - `audio/`: plays music and effects from core events (see SPEC.md
    "Sound"). `audio/index.ts` `createSound(muted): Sound` with `unlock()`,
    `setMuted(boolean)`, `play(events)`, `startMusic(level)`,
    `setLevel(level)`, `setVisible(boolean)`; it unlocks the audio context
    on the first user gesture. Hidden (`setVisible(false)`, also read live
    from `document.visibilityState`) stops the sequencer and closes the
    context; visible (and the next tap if it does not run and is interrupted
    or older than about 1 s) creates a fresh
    one with the current mute setting, and the wanted loop restarts from
    bar 1. Missing or failing Web Audio (no `AudioContext`, a
    throwing constructor, a rejected `resume()`) means "no sound" and never
    throws; mute and its saved setting still work. All voices go through one
    master `GainNode`, the last node before `destination`; mute sets
    `cancelScheduledValues` plus `gain.value` directly.
    Milestone 2: `Sound` gains `setMusicOn(on)` and `setEffectsOn(on)`
    (SPEC.md "Sound", switches); mute stays the master gain over both.
    `audio/music.ts` `createMusic(ctx, out): Music` and `tempoFor(level)`
    schedule the loop up to `ctx.currentTime` plus a lookahead; audio time
    never drives game logic. The music has two modes, menu and game
    (SPEC.md "Sound"); `Sound` gains `startMenuMusic()` and
    `setUrgent(boolean)` (less than a third of the timer left), and the pure
    `layersFor(level): MusicLayer[]` (`"bassOctaves" | "arp2" | "fastArp"`)
    names the game layers playing at a level; `Music` gains `startMenu()` and
    `setUrgent(urgent)`.
  - `storage.ts`: reads and writes the keys of "Save format"; every read
    validates and drops what it cannot use (SAVE-04). Settings:
    `SETTINGS_KEY`, `loadMuted()`, `saveMuted(muted)`, `loadPalette()`,
    `savePalette(id)`; both keep the other field of the settings object.
    Milestone 2 adds `type Settings = { muted: boolean; palette: PaletteId;
    music: boolean; effects: boolean; reducedEffects: boolean | null;
    vibration: boolean }` (`null`: not set, follow the device),
    `loadSettings(): Settings` and `saveSettings(patch: Partial<Settings>)`,
    which keeps every other field; the four functions above stay. Running game:
    `SAVE_KEY`, `loadSave(): GameState | null` (full shape check, removes
    what fails), `saveGame(state)`, `clearSave()`.
  - `haptics.ts` (milestone 2): `createHaptics(enabled): Haptics` with
    `supported: boolean` (`navigator.vibrate` exists), `setEnabled(on)` and
    `play(events)`, which vibrates by the patterns of SPEC.md "Settings and
    effects" and never throws.
  - `screens/dom.ts` `muteButton(muted, onToggle): { node, set }`: one mute
    button (label "Mute", `aria-pressed` for the state) used by `showStart`
    and `mountHud`, which each take it; `pauseButton(onPause)`, a button
    labelled "Pause". Signatures: `showStart(root, best, onPlay, mute,
    onHowToPlay, onSettings)`, `mountHud(root, mute, onPause)`; `toggle(label,
    on, onChange): HTMLButtonElement` is the switch building block.
  - `screens/howtoplay.ts`: `POSITION_SENTENCE`, the pure
    `howToPlayPages(tuning?): { topic, lines }[]` (page 1 holds the
    sentence) and `showHowToPlay(root, onBack, palette, reduced = false)`,
    which draws each page's picture on a small canvas through
    `render/pictures.ts` `drawHowToPicture(canvas, topic, palette, reduced =
    false)` (without glow when `reduced`), which shares `drawOutlines(ctx,
    l)` with `render/board.ts`; the sentence
    carries `data-testid="position-sentence"`, each page
    `data-testid="howto-page"` with `data-topic`. `screens/settings.ts`
    (replaces `screens/colours.ts` in milestone 2) `showSettings(root,
    settings, { onPalette, onMusic, onEffects, onBack }): () => void` (phase
    07); phase 08 adds `onReducedEffects`, `onVibration` and a trailing
    `canVibrate`; each palette button is named after
    its palette, holds an `aria-hidden` preview canvas and carries
    `aria-pressed`; each switch is a `toggle`; the view stays open after a
    change. `screens/pause.ts`:
    `showPause(root, { onResume, onHowToPlay, onSettings, onNewGame, onMenu })`; while it
    shows, `#board` has `visibility: hidden`. "Menu" switches to the menu
    loop, calls `clearSave()` and shows the start screen.
  - Lifecycle: `visibilitychange` to hidden and `pagehide` send `pause` and
    save; a restored save starts in status `paused` with the board hidden.
    When the page becomes visible again the game stays paused; "Resume"
    restarts the music.
- Depends on: core, layout and gestures, Tuning.

### PWA shell

- Purpose: offline play and home-screen install.
- Interface: a web app manifest (`display: "standalone"`,
  `orientation: "portrait"`, icons 192/512 px and a maskable one) and a
  service worker that precaches every built file except `version.json`, generated at build time
  (see SPEC.md "Stack"). The app is served under the base path
  `/neon-pounce/`; every URL in the build is relative to it.
  `registerType: "prompt"` without a refresh handler and with `clientsClaim`
  but no `skipWaiting`, so the first visit is controlled and a new version loads
  only at the next start; `NO_SW=1` sets `injectRegister: false` plus
  `selfDestroying`. Manifest icons, favicon and apple-touch-icon live in
  `public/`.
- Depends on: the built app.

### Simulation (`sim/`)

- Purpose: bots play the headless core to measure and guard the balance
  goals (decisions/simulation-role.md, decisions/soft-goals.md).
- Interface:

```ts
interface Bot { name: string; decide(state: GameState, rng: Rng): BotAction; thinkMs(state: GameState, rng: Rng): number; errorRate: number; }
type BotAction = { type: "tap"; ring: RingIndex } | { type: "swipe" };
function beginnerBot(): Bot;
function skilledBot(dial: number): Bot;                 // dial 0..1, the sorting inclination
const DIALS: readonly number[];                         // 0, 0.25, 0.5, 0.75, 1 (sim/types.ts)
const DEFAULT_DIAL: number;                             // 0.5
function playGame(bot: Bot, seed: number, tuning?: Tuning): GameResult;
interface GameResult { seed: number; placements: number; level: number; score: number; firstClearAt: number | null;
                       singleColourRings: number; longestCombo: number; movesWithEmptyStock: number; movesWithFullStock: number; moves: number;
                       ringsCleared: number; hitLimit: boolean; }
interface SuiteResult { configs: { name: string; dial: number | null; games: GameResult[] }[]; tuning: Tuning; }
interface CheckResult { id: string; passed: boolean; measured: string; limit: string; }  // id "SIM-02".."SIM-06"
function runSuite(tuning?: Tuning): SuiteResult;      // all bots x all seeds of SPEC.md "Simulation"
function evaluateChecks(s: SuiteResult): CheckResult[];  // sim/checks.ts
function median(values: number[]): number;              // sim/report.ts
function quartiles(values: number[]): { min: number; q1: number; median: number; q3: number; max: number }; // sim/report.ts, linear interpolation
function renderReport(s: SuiteResult, checks: CheckResult[]): string; // Markdown
function writeReport(path: string, tuning?: Tuning): { suite: SuiteResult; checks: CheckResult[] }; // runSuite + checks + renderReport to a file
```

  `playGame` runs the core with virtual time: per piece it draws the bot's
  thinking time from the bot's own RNG (seeded from the game seed, separate
  from `state.rng`), sends `tick` for it, or lets the timer run out if the
  thinking time is longer, and then the bot's action, or with the error rate
  a tap on a random other ring. `sim/cli.ts` (`npm run sim`) runs the suite,
  prints the check results and writes `sim/report.md`; `sim/checks.test.ts`
  runs the same suite in the unit tests and fails on a failed check.
- Depends on: core, Tuning.

## Save format

Three `localStorage` keys, each a JSON object with a `format` number. A value
with another `format`, unparsable JSON or a failed shape check is removed and
treated as absent (SAVE-04). There are no migrations in milestone 1: a newer
format drops an older running game, never the best score (a new best-score
format must read the old one).

| Key | Value | Written |
|-----|-------|---------|
| `neon-pounce:save` | `GameState` (its `format` is 1); removed at game over | when a game starts, after every tap and swipe, on pause and resume, `visibilitychange` hidden and `pagehide`, and after a restore; never on `tick` |
| `neon-pounce:best` | `{ "format": 1, "score": number }` | at game over when beaten |
| `neon-pounce:settings` | `{ "format": 1, "muted": boolean, "palette"?: "arcade" \| "candy" \| "signal", "music"?: boolean, "effects"?: boolean, "reducedEffects"?: boolean, "vibration"?: boolean }`; a missing or unknown `palette` reads as `"arcade"`, a missing `music`, `effects` or `vibration` as `true`, a missing `reducedEffects` as "follow the device" | on toggling mute, choosing a palette and changing a switch |

The e2e tests read these keys to observe the board, which the canvas does
not expose.

## Flows

- Move: pointer up -> `classifyGesture` -> `ringAt` -> `step(tap|swipe)` ->
  events -> renderer animations, audio, HUD -> save.
- Frame: `requestAnimationFrame` -> `step(tick, delta)` (only while
  `playing`) -> possible `timeout` events -> draw.
- Background: `visibilitychange` hidden -> `step(pause)` -> save; visible ->
  stays paused until the player taps "Resume"; the audio context closed on
  hide is replaced by a fresh one when visible, and again on that tap if it
  does not run.
- Start: saved game present -> pause screen ("Resume" / "New game");
  otherwise start screen.

## Extension to the target vision

- Polish and balance: numbers change in `tuning.ts`, checked by
  `npm run sim`; visual and sound polish stays inside `render/` and `audio/`
  and does not touch the core.
- Packaged store apps: Capacitor wraps the built `dist` folder as it is,
  built with `BASE_PATH=./` and `NO_SW=1` (both build settings, SPEC.md
  "Stack"); the app uses only web APIs that run in a WebView. A
  Trusted Web Activity is not the route: it needs `/.well-known/` at the
  origin root, which a GitHub Pages project path does not have.
- Possible later items stay open: a daily challenge is `newGame(seed)` with a
  date-derived seed; further modes are `Tuning` variants or new inputs;
  achievements and statistics read core events; further colour themes and a
  colour-blind mode swap palette and symbols in `render/` (colours are
  indices); further languages replace the text module of `screens/`;
  vibration hangs on core events like audio (built in milestone 2); an online leaderboard would
  read the game-over result without changing the core.

## Verified assumptions

- Balance: with the starting numbers and bots of SPEC.md the hard checks
  SIM-02 to SIM-06 pass on four seed ranges (E1).
- One core for browser and Node: the same `.ts` files run with Node 26 type
  stripping, build with Vite 8 and type-check with TypeScript 7 (E2).
- E2e: touch and mouse pointer input, fixed randomness through an init
  script, Playwright's clock and offline reload through the service worker
  work in mobile Chromium and mobile WebKit on Windows (E3). Input code must
  not filter by `pointerType`.
- Simulation speed: the full suite runs in about a second, so it runs with
  every unit test run (E1).
