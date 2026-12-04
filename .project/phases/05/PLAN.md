# Phase 05: Pause, saving, how to play and offline

## Interfaces

The core keeps its types; `step` gains the behaviour of `pause` and
`resume` (CONTEXT.md). The save format is the one of ARCHITECTURE.md "Save
format" (`neon-pounce:save` holds the `GameState` as is). New and changed
app interfaces:

```ts
// src/core/game.ts (05-01): step(state, { type: "pause" })  playing -> paused, events [{ type: "paused" }]
//                            step(state, { type: "resume" }) paused -> playing, events [{ type: "resumed" }]
// Every other input while paused, and pause/resume in any other status, return the
// state unchanged with no events. timerMs, spawnAgeMs and mistaps are never touched
// by pause or resume; the input grace applies to taps and swipes only.

// src/app/storage.ts (05-02)
export const SAVE_KEY = "neon-pounce:save";
/**
 * The saved running game, or null. A value that is not JSON, has another `format`,
 * or fails the shape check is removed and null returned. Shape check: every field
 * of GameState with its type; seed and the four rng numbers uint32; rings 6 x 6 of
 * null | { kind: "segment", colour 0..5 } | { kind: "joker" }; current a valid Piece
 * (segment position 0..5, colour 0..5); timerMs number or null; counters finite
 * numbers >= 0 (level 1..12, combo 0..comboMax); bags with entries 0..5;
 * lastWasBonus boolean; status "playing" or "paused"; no extra checks of game logic.
 * Storage that throws counts as absent.
 */
export function loadSave(): GameState | null;
/** Writes the state as JSON; storage failures are ignored. */
export function saveGame(state: GameState): void;
/** Removes the save; storage failures are ignored. */
export function clearSave(): void;

// src/app/screens/howtoplay.ts (05-03)
export const POSITION_SENTENCE = "Each piece keeps its spot — you only choose the ring.";
export interface HowToPlayText { sentence: string; lines: string[]; }  // at most 8 lines
/** Pure: every number in `lines` is computed from `tuning` (DOC-04); no DOM access. */
export function howToPlayText(tuning?: Tuning): HowToPlayText;
/** Overlay: the sentence first in large type (data-testid "position-sentence"), the lines, button "Back". */
export function showHowToPlay(root: HTMLElement, onBack: () => void): () => void;

// src/app/screens/pause.ts (05-05)
export interface PauseActions { onResume(): void; onHowToPlay(): void; onNewGame(): void; }
/** Overlay "Paused" with buttons "Resume", "How to play", "New game"; no mute button. */
export function showPause(root: HTMLElement, actions: PauseActions): () => void;

// src/app/screens/dom.ts (05-05)
/** Icon button of UI-SPEC.md: <button aria-label="Pause"> with a two-bar line icon. */
export function pauseButton(onPause: () => void): HTMLButtonElement;

// src/app/screens/start.ts, hud.ts (05-05): extended, existing parameters unchanged
export function showStart(root: HTMLElement, best: number, onPlay: () => void, mute: MuteButton,
                          onHowToPlay: () => void): () => void;   // adds button "How to play" after "Play"
export function mountHud(root: HTMLElement, mute: MuteButton, onPause: () => void): Hud; // pause button before mute
```

Contract with the e2e tests (05-05, 05-06): button names "Pause",
"Resume", "How to play", "New game", "Back"; the pause view has the heading
"Paused"; while the pause view shows (pause button, background or a restored
save) `#board` has `visibility: hidden`, so `#board-canvas` counts as hidden;
otherwise it is visible.

App flows (05-06): every tap or swipe that changed the state saves it, a
game over clears the save; the pause button, `visibilitychange` with
`document.visibilityState === "hidden"` (read at each event) and `pagehide`
step `pause` when playing, save, stop the music and show the pause view; a
page that becomes visible stays paused; "Resume" steps `resume`, saves,
starts the music and hides the view; "New game" from pause starts a new game
at once (the abandoned score is not offered as best). At boot a save from
`loadSave()` is restored, a `playing` one passed through `step(pause)`, the
HUD mounted and the pause view shown; without a save the start screen
appears. "How to play" returns with "Back" to the view it was opened from.

PWA shell (05-04): `VitePWA` with `registerType: "prompt"` and no refresh
handler, `injectRegister: NO_SW ? false : "auto"`, `selfDestroying: !!NO_SW`,
manifest name and short_name "Neon Pounce", `start_url`, `scope` and `id`
the Vite base, `display: "standalone"`, `orientation: "portrait"`,
`theme_color` and `background_color` `#0b0618`, `lang: "en"`, icons
`pwa-192x192.png`, `pwa-512x512.png`, `maskable-icon-512x512.png`
(purpose "maskable"); `includeAssets` `favicon.svg` and
`apple-touch-icon-180x180.png`; all icons in `public/`.

## Plans

- [x] 05-01 Core: pause and resume
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: SAVE-01 | Tests: src/core/game.test.ts (Core/SAVE_01)
  - Reads: ARCHITECTURE "Rules core"; CONTEXT.md "Technical choices" (core); this plan's Interfaces; TESTS.md
  - Size: ~40 lines in 1 file
  - Adjusts: -
  - [x] `src/core/game.ts`: `step` handles `pause` (playing -> paused, event `paused`) and `resume` (paused -> playing, event `resumed`), ignores every other input while paused, and leaves timer, spawn age and mis-tap count untouched; drop the "phase 05" placeholder
  - [x] Run `npx vitest run src/core`

- [x] 05-02 Storage: the running game's save
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: SAVE-03, SAVE-04 | Tests: src/app/storage.test.ts
  - Reads: ARCHITECTURE "Rules core" (GameState), "Save format"; DECISIONS "Save format in localStorage"; CONTEXT.md; this plan's Interfaces; TESTS.md
  - Size: ~150 lines in 1 file
  - Adjusts: -
  - [x] `src/app/storage.ts`: `SAVE_KEY`, `loadSave` with the full shape check of the Interfaces (removing what fails), `saveGame`, `clearSave`, all tolerant of throwing storage, in the style of `loadBest`
  - [x] Run `npx vitest run src/app`

- [x] 05-03 How to play: text and screen
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: UI-03, DOC-04 | Tests: src/docs.test.ts (Docs/DOC_04)
  - Reads: UI-SPEC "Typography", "Building blocks" (button, overlay), "Views" (How to play), "Language of the interface"; SPEC "Game rules in numbers", "Manual test with a test person" (the sentence); CONTEXT.md "Assumptions" (the eight lines); README.md "How to play" (wording); this plan's Interfaces; TESTS.md
  - Size: ~130 lines in 2 files
  - Adjusts: -
  - [x] `src/app/screens/howtoplay.ts`: `POSITION_SENTENCE`, `howToPlayText(tuning)` with the eight lines of CONTEXT.md, every number formatted from the tuning (ms as seconds, levels table first and last row, combo maximum, bonus start), and `showHowToPlay` with the sentence first in large type, the lines and "Back"
  - [x] `src/app/style.css`: the large position sentence and the line list inside the 420 px overlay, fitting a phone screen without scrolling
  - [x] Run `npx vitest run src/docs.test.ts`

- [x] 05-04 PWA shell: manifest, service worker and icons
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: PWA-01 | Tests: e2e/offline.spec.ts, e2e/harness.ts (service worker wait)
  - Reads: SPEC "Stack" (vite-plugin-pwa, BASE_PATH, NO_SW); ARCHITECTURE "PWA shell", "Extension to the target vision"; UI-SPEC "Colours"; RESEARCH.md "PWA shell"; E3, E10 (offline); CONTEXT.md (icon look, update behaviour, icons by Playwright screenshot); this plan's Interfaces; TESTS.md
  - Size: ~120 lines in 4 files plus 5 icon files
  - Adjusts: -
  - [x] `public/favicon.svg`: the icon (glowing cyan ring with one magenta wedge on `#0b0618`, content inside the maskable safe zone); render `pwa-192x192.png`, `pwa-512x512.png`, `maskable-icon-512x512.png` and `apple-touch-icon-180x180.png` into `public/` once with a throwaway script in the scratchpad that screenshots the SVG through the project's Playwright (script not committed, no new dependency)
  - [x] `vite.config.ts`: `VitePWA` as in the Interfaces; `index.html`: `<link rel="icon">` for the SVG and `<link rel="apple-touch-icon">` with paths starting with `/` so Vite applies the base
  - [x] Check `npm run build` (manifest fields, icons and `index.html` in the precache, `version.json` not precached) and `NO_SW=1 npm run build` (manifest present, no registration script); run `npx playwright test e2e/offline.spec.ts`, then `npx playwright test e2e/game.spec.ts e2e/sound.spec.ts e2e/layout.spec.ts` (every test now runs under the service worker; save.spec and howtoplay.spec wait for 05-06)

- [x] 05-05 Screens: pause view, pause button, how-to-play entry
  - Wave: 2 | Depends on: 05-03 | Review: alone
  - Requirements: SAVE-01, UI-03 | Tests: - (through 05-06)
  - Reads: UI-SPEC "Building blocks", "Views" (Start, Pause, Resume after reload), "Behaviour" (accessibility); ARCHITECTURE "Browser app" (screens/); DECISIONS "One mute button and audio unlock", "HUD test ids hold bare numbers, one screen in the DOM"; CONTEXT.md; this plan's Interfaces
  - Size: ~140 lines in 6 files
  - Adjusts: e2e/harness.ts, e2e/howtoplay.spec.ts, e2e/offline.spec.ts: "Play" lookups use exact: true (what they check stays)
  - [x] `src/app/screens/dom.ts` `pauseButton`; `src/app/screens/hud.ts` takes `onPause` and shows the pause button before the mute button within the 48 px row
  - [x] `src/app/screens/pause.ts` `showPause`; `src/app/screens/start.ts` takes `onHowToPlay` and shows "How to play" after "Play"; `src/app/style.css` for the pause view and the hidden board class
  - [x] `src/app/main.ts`: pass no-op callbacks for the new parameters (05-06 wires them), then run `npm run typecheck`, `npm run lint` and `npx playwright test e2e/game.spec.ts e2e/sound.spec.ts e2e/layout.spec.ts --project mobile-chromium` (start screen and HUD changed; the new specs of 05-06 fail until it is done)

- [x] 05-06 App: pause, background, saving and restore
  - Wave: 3 | Depends on: 05-01, 05-02, 05-04, 05-05 | Review: alone
  - Requirements: SAVE-01, SAVE-02, SAVE-03, SAVE-04, UI-03 | Tests: e2e/save.spec.ts, e2e/howtoplay.spec.ts, e2e/harness.ts
  - Reads: ARCHITECTURE "Browser app" (main.ts, Lifecycle), "Save format", "Flows"; UI-SPEC "Views"; DECISIONS "Sound plays only on a running context", "Board and HUD around the start screen"; E10; CONTEXT.md; this plan's Interfaces (app flows, test contract); TESTS.md
  - Size: ~150 lines in 1 file
  - Adjusts: -
  - [x] `src/app/main.ts`: save after every state-changing tap or swipe, clear at game over; pause through the button, `visibilitychange` hidden and `pagehide` (step, save, `stopMusic`, pause view, board hidden); "Resume" (step, save, unlock and `startMusic` at the current level, board shown); "New game" from pause; restore at boot; "How to play" from start and pause with "Back" to the view it came from; replace the no-op callbacks of 05-05
  - [x] Run `npx playwright test e2e/save.spec.ts e2e/howtoplay.spec.ts`, then `npm run e2e` (main.ts drives every e2e test)

- [x] 05-07 Documentation
  - Wave: 4 | Depends on: 05-06 | Review: alone
  - Requirements: DOC-01, DOC-02, DOC-03, DOC-04 | Tests: src/docs.test.ts
  - Reads: SPEC "Documentation"; REQUIREMENTS "Documentation"; CONTEXT.md; README.md
  - Size: ~70 lines in 1 file
  - Adjusts: -
  - [x] README.md: "How to play" / "Start and game over": pause button, pausing in the background, resume after a reload, the in-game "How to play" (numbers only from the tuning file); "Tests": the lifecycle helpers (visibility override, discarded-tab stand-in) and the offline test; "Build and deployment": manifest, service worker, update on the next start, icons in `public/` and `NO_SW=1`; "Architecture": the `neon-pounce:save` key, pause and how-to-play screens

## Close

- Unit suite and lint in full: green (202 tests).
- End-to-end: last phase of milestone 1, so all ran: `npm run e2e` green on d22cc66 (24 runs in mobile-chromium, mobile-webkit and desktop-chromium); since then only README.md and planning documents changed.
- Verifier (whole milestone): one blocker, a README sentence on music after switching away, fixed; ARCHITECTURE.md "PWA shell" now says `version.json` is not precached; the AV-03 guide in phases/04/CHECKS.md was updated to the pause on leaving.
- Manual check UI-04 waits in CHECKS.md; the phase was closed before it (Chain phases: yes, Manual checks: at the end).
