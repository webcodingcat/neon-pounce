# F1 Feedback fixes

Findings from the manual checks of milestone 1 (/wcc:report, 2026-12-04).
The wishes are already worked into IDEA.md, REQUIREMENTS.md, SPEC.md,
UI-SPEC.md, ARCHITECTURE.md and DECISIONS.md; build what those say.

Requirements: UI-06, UI-07, UI-08, AV-07, AV-08, AV-09, AV-10, AV-11.

## Findings

- change (2026-12-04, /wcc:report): Colours hard to tell apart (AV-10, AV-11).
  - The user played on the phone and could hardly tell yellow `#ffe23d` from
    lime `#7dff3d`; they asked for bold, poppy colours.
  - Shown three proposals as board previews; the user wants all three
    selectable, Arcade by default, chosen in a "Colours" view on the start
    screen and remembered on the device.
  - Changed: UI-SPEC.md "Colours" and "Views" (Start, Colours);
    ARCHITECTURE.md `render/palettes.ts`, `screens/colours.ts`, storage and
    "Save format" (optional `palette` in the settings key).
- change (2026-12-04, /wcc:report): No way to abandon a game (UI-06).
  - The user wanted to end a running game and return to the main menu.
  - Chosen: a "Menu" button on the pause screen that discards the game (no
    game-over view, best score unchanged, save removed) and shows the start
    screen.
  - Changed: UI-SPEC.md "Views" (Pause); ARCHITECTURE.md `screens/pause.ts`.
- change (2026-12-04, /wcc:report): "How to play" too thin (UI-03, UI-07, UI-08, DOC-04).
  - The user found the text-only list not detailed enough, wanted pictures
    and an explanation of joker and cleaner.
  - Chosen: eight short pages with pictures in the game look, page 1 the
    position sentence; numbers still from the tuning file.
  - Changed: UI-SPEC.md "Views" (How to play); ARCHITECTURE.md
    `screens/howtoplay.ts`. Existing UI-03 and DOC-04 tests adjust to the
    page structure, not what they check.
- change (2026-12-04, /wcc:report): No music on the start screen (AV-07).
  - During the AV-03 check the start screen was silent; the user wants music
    there too.
  - Chosen: a calm menu loop from the first tap, stopping when a game starts.
  - Changed: SPEC.md "Sound"; ARCHITECTURE.md `audio/`.
- minor (2026-12-04, /wcc:report): Game music too plain (AV-08, AV-09).
  - The user found the music plain; it does not add to the stress.
  - Chosen: 110 to 150 bpm, layers from levels 4, 7 and 10, a driving tick
    while less than a third of the timer is left.
  - Changed: SPEC.md "Sound".
- minor (2026-12-04, /wcc:report): Rings too close together (AV-01).
  - The user found the board cramped; neighbouring rings nearly touch
    (centres at 33.5 %, radius 15.5 % of the board size).
  - Chosen: centres at 35 %, radius 14 %, gap 7 %; the outer edge stays.
  - Changed: UI-SPEC.md "Board". Tap mapping (MOVE-10) follows the layout;
    its tests read the layout, not fixed numbers.

Manual at the close (CHECKS.md): AV-07, AV-09, AV-11, UI-08, and AV-01 for
the wider ring gaps (a look, no test row).

## Findings from manual testing

- bug (2026-12-04, /wcc:report): Music goes on in the background on the iPhone (AV-07).
  - The user was on the start screen with the menu loop playing, then sent the browser to the background on an iPhone (Safari); the music kept playing, much slower.
  - Expected: no music while the page is hidden; the wanted loop starts again when the page is visible (SPEC.md "Sound"). The slowdown points at the sequencer's `setInterval` being throttled while the audio context keeps running, which `navigator.audioSession.type = "playback"` allows in the background; suspending the context or stopping the sequencer on `visibilitychange` hidden (and `pagehide`) should be verified against that.
  - No test can reproduce a real iPhone; the e2e visibility override (E10) can show that the loop stops and nothing is scheduled while hidden. The user re-checks AV-07 on the phone.
- change (2026-12-04, /wcc:report): The cleaner scores like a cleared ring (SCORE-03, UI-07, DOC-04).
  - The user read "It scores no points" on the cleaner page and found the cleaner pointless; chosen: it scores like a normal clear.
  - Changed: REQUIREMENTS.md SCORE-03; SPEC.md "Game rules in numbers" (Cleaner, Combo); UI-SPEC.md "Views" (How to play page 7); DECISIONS "Cleaner scores like a cleared ring". The How-to-play cleaner text, the README rules and `npm run sim` follow; the simulation checks must still pass.
- change (2026-12-04, /wcc:report): Chiptune-arcade music (AV-08, AV-09).
  - The user found that the beat rises but the calm synthwave harmony pulls the tension down and soon sounds hectic; from three played demos they chose the chiptune-arcade direction (square arpeggios, triangle bass, noise percussion, 120 to 140 bpm).
  - Changed: REQUIREMENTS.md AV-08; SPEC.md "Sound"; DECISIONS "Chiptune music, menu loop on pause and game over, silence in the background". The user re-checks AV-09 on the phone.
- change (2026-12-04, /wcc:report): Menu loop also on pause and game over (AV-07).
  - The user wants the menu music on the pause and game-over screens too, including "How to play" opened from pause; "Resume" and "Again" bring the game music back.
  - Changed: REQUIREMENTS.md AV-07; SPEC.md "Sound"; ARCHITECTURE.md "Browser app" ("Menu" switches to the menu loop).
- bug (2026-12-04, /wcc:report, second check): Music still plays on in the background on the iPhone (AV-07).
  - After F1-10 the user sent Safari to the background on the start screen and during a game; the music kept playing, much slower, until the browser was closed completely. The menu loop on all screens fits.
  - Cause found: on iOS 17.5 and later WebKit keeps Web Audio running in the background when `navigator.audioSession.type = "playback"` (WebKit bug 261554), and the visibility-based stop does not take effect there; the slowdown comes from throttled timers.
  - Chosen by the user: drop the playback session; the game sets no audio session type, so iOS stops the audio in the background and the silent switch mutes the game. Changed: SPEC.md "Sound"; DECISIONS "No playback audio session". Keep the visibility handling of F1-10. The user re-checks AV-07 on the iPhone.
- change (2026-12-04, /wcc:report, second check): Bass octave jumps instead of the hi-hat from level 4 (AV-08, AV-09).
  - The user dislikes the ticking noise hi-hat on the off-sixteenths from level 4; chosen: from level 4 the triangle bass jumps between root and octave in sixteenths, no hi-hat; from level 10 only the main arpeggio doubles.
  - Changed: SPEC.md "Sound"; ARCHITECTURE.md `MusicLayer = "bassOctaves" | "arp2" | "fastArp"`; DECISIONS "Bass octave jumps instead of the hi-hat". The AV_08 test follows the new layer names. The user re-checks AV-09.
- bug (2026-12-04, /wcc:report, third check): No sound after returning from the background on the iPhone (AV-07).
  - After F1-12 the music stopped when Safari went to the background, as wanted, but after returning it never came back, and after "Play" no sound at all was heard (effects included) until the page was reloaded.
  - Probable cause: without the playback session iOS interrupts the audio context in the background; the context stays `interrupted` and its `suspend()`/`resume()` promises never settle, so the game resumes nothing. Not reproducible in the test browsers.
  - Fix confirmed by the user: after the page was hidden the game closes the old audio context and creates a fresh one (on return, and again on the next tap if it does not run), keeping the mute setting; music starts at the latest with the first tap after returning. Changed: SPEC.md "Sound"; DECISIONS "Fresh audio context after the background". The user re-checks AV-07 and AV-09.
- change (2026-12-04, /wcc:report, fourth check): Swipe tolerance (MOVE-12, MOVE-11).
  - In the rush the user often slides a finger slightly while tapping a ring, and the piece is thrown away instead of placed (today any movement of 30 px or more is a swipe).
  - Chosen by the user: a movement that ends on the ring it started on is always a tap, and a swipe must be quick (on average at least 0.3 px per ms); a slow slide counts as a tap on the ring under the touch-down point. Deliberate swipes stay as easy as now.
  - Changed: REQUIREMENTS.md MOVE-12; SPEC.md "Rules and numbers" (Gesture); ARCHITECTURE.md Tuning `swipeMinSpeed`, `Gesture`, `classifyGesture(g)`; DECISIONS "Swipe tolerance". The page swipe of "How to play" stays as it is.

## Interfaces

```ts
// src/app/render/palettes.ts (new)
export type PaletteId = "arcade" | "candy" | "signal";
export const PALETTE_IDS: readonly PaletteId[];            // ["arcade", "candy", "signal"], the order of the "Colours" view
export const PALETTE_NAMES: Record<PaletteId, string>;     // "Arcade", "Candy", "Signal" (button names)
export const PALETTES: Record<PaletteId, readonly string[]>; // six "#rrggbb" each, index = core Colour (UI-SPEC.md "Colours")
export const DEFAULT_PALETTE: PaletteId;                   // "arcade"
export function isPaletteId(value: unknown): value is PaletteId;

// src/app/render/sprites.ts (changed; PALETTE removed)
export function buildSprites(l: Layout, dpr: number, palette: PaletteId): Sprites;

// src/app/render/board.ts (added; drawBoard and resizeCanvas keep their signatures)
export function setPalette(id: PaletteId): void;            // the board's sprite cache keys on size, pixel ratio and palette

// src/app/storage.ts (added)
export function loadPalette(): PaletteId;                   // missing settings, missing or unknown "palette" -> "arcade"; never removes a key for an unknown palette
export function savePalette(id: PaletteId): void;           // writes { format: 1, muted, palette }, muted as stored (false if none)
// saveMuted(muted) keeps a stored valid "palette" and adds no field otherwise

// src/app/audio/music.ts (changed)
export type MusicLayer = "bassOctaves" | "arp2" | "fastArp";   // from level 4, 7, 10 (SPEC.md "Sound"; renamed by F1-13)
export function tempoFor(level: number): number;            // 110 at level <= 1, linear to 150 at level >= 12
export function layersFor(level: number): readonly MusicLayer[]; // layers playing at a level, in the order above
export interface Music {
  start(level: number): void;     // game loop
  startMenu(): void;              // calm menu loop, about 90 bpm, no drums
  setLevel(level: number): void;  // tempo and layers from the next bar; no-op unless the game loop plays
  setUrgent(urgent: boolean): void; // driving tick on every sixteenth from the next step; game loop only
  stop(): void;
  readonly playing: boolean;
}

// src/app/audio/index.ts (Sound, added)
startMenuMusic(): void;           // wanted menu loop; plays when running, unmuted and visible
setUrgent(urgent: boolean): void;

// src/app/screens/howtoplay.ts (howToPlayText and HowToPlayText removed)
export type HowToTopic = "position" | "place" | "mistap" | "discard" | "clear" | "joker" | "cleaner" | "levels";
export interface HowToPage { topic: HowToTopic; lines: string[]; } // at most three lines; page 1: lines[0] === POSITION_SENTENCE
export function howToPlayPages(tuning?: Tuning): HowToPage[];      // eight pages in the order of the topics above
export function showHowToPlay(root: HTMLElement, onBack: () => void, palette: PaletteId): () => void;
// DOM: each page data-testid="howto-page" data-topic=<topic>, holding one <canvas> picture;
// the sentence data-testid="position-sentence"; buttons "Back" and "Next" ("Done" on the last page).

// src/app/render/pictures.ts (new, used by howtoplay.ts)
export function drawHowToPicture(canvas: HTMLCanvasElement, topic: HowToTopic, palette: PaletteId): void; // synchronous

// src/app/screens/colours.ts (new)
export function showColours(root: HTMLElement, current: PaletteId, onChoose: (id: PaletteId) => void, onBack: () => void): () => void;
// one <button> per palette named by PALETTE_NAMES, holding a preview <canvas>; aria-pressed="true" on the chosen one

// src/app/screens/start.ts: showStart(root, best, onPlay, mute, onHowToPlay, onColours)
// src/app/screens/pause.ts: PauseActions gains onMenu(): void; button "Menu" after "New game"
```

Changed by the findings from manual testing (F1-08 to F1-11); no signature
changes, only meanings:

```ts
// src/core/types.ts (unchanged shape) — a cleaner on a ring with at least one segment emits
// { type: "ringCleared", ring, byCleaner: true, singleColour: <ring full && isSingleColour>,
//   combo: <combo after this clear, max comboMax>, points: clearPoints(multiplier before any level-up, singleColour, combo) };
// no "placed" event and no placement points for a cleaner; on an empty ring only "cleaned", score and combo unchanged.

// src/app/audio/music.ts
export function tempoFor(level: number): number;  // 120 at level <= 1, linear to 140 at level >= 12
// MusicLayer is "bassOctaves" | "arp2" | "fastArp" since F1-13 (DECISIONS "Bass octave jumps instead of the hi-hat").

// src/app/audio/index.ts (Sound, same methods)
setVisible(visible: boolean): void; // hidden: stop the sequencer and suspend the context; visible: resume, the wanted loop restarts from bar 1 once the context runs
// syncMusic also reads document.visibilityState itself (E10: never cached), so no loop starts while the page is hidden
```

Changed by the second check (F1-12 to F1-14):

```ts
// src/app/audio/music.ts (replaces the layer names above; DECISIONS "Bass octave jumps instead of the hi-hat")
export type MusicLayer = "bassOctaves" | "arp2" | "fastArp";
// "bassOctaves" from level 4: triangle bass in sixteenths, alternating root and octave; no hi-hat anywhere
// "arp2" from level 7: unchanged second, higher square arpeggio in eighths
// "fastArp" from level 10: the main square arpeggio in sixteenths (the bass stays as bassOctaves)
export function layersFor(level: number): readonly MusicLayer[]; // same signature, the names above in this order

// src/app/audio/index.ts: Sound.unlock() no longer touches navigator.audioSession (DECISIONS "No playback audio session")
```

## Plans

- [x] F1-01 Palettes and ring gaps in the renderer
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: AV-10, AV-11 | Tests: - (AV-10 proved in e2e/colours.spec.ts after F1-06)
  - Reads: UI-SPEC.md "Colours", "Board"; ARCHITECTURE.md "Browser app" (`render/`); EXPERIMENTS.md E11
  - Size: ~90 lines in 4 files
  - Adjusts: -
  - [x] Add `src/app/render/palettes.ts` with the three palettes of UI-SPEC.md; `buildSprites` in `src/app/render/sprites.ts` takes the palette and `PALETTE` goes; `src/app/render/board.ts` gets `setPalette` and keys its sprite cache on size, pixel ratio and palette.
  - [x] Set ring centres to 0.35 and ring radius to 0.14 of the board size in `src/app/layout.ts`.

- [x] F1-02 Palette setting in storage
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: AV-10 | Tests: src/app/storage.test.ts
  - Reads: ARCHITECTURE.md "Browser app" (`storage.ts`), "Save format"
  - Size: ~60 lines in 1 file
  - Adjusts: -
  - [x] Add `loadPalette` and `savePalette` to `src/app/storage.ts`; `saveMuted` keeps a stored palette; the settings shape check accepts an optional `palette` and an unknown one reads as Arcade without dropping `muted`.

- [x] F1-03 Menu loop and tension in the music
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: AV-07, AV-08, AV-09 | Tests: src/app/audio/music.test.ts
  - Reads: SPEC.md "Sound"; ARCHITECTURE.md "Browser app" (`audio/`); DECISIONS "Music loop and mix", "Sound plays only on a running context"; EXPERIMENTS.md E9
  - Size: ~240 lines in 2 files
  - Adjusts: -
  - [x] In `src/app/audio/music.ts`: `tempoFor` from 110 to 150 bpm, `layersFor` and the three layers (sixteenth hi-hat, higher second arpeggio, pulsing bass) switched per bar, the urgent tick, and a calm menu loop (about 90 bpm, pad and soft arpeggio, no drums).
  - [x] In `src/app/audio/index.ts`: `startMenuMusic` and `setUrgent`; the wanted music is menu, game or none, and the existing rules (running context, unmuted, visible) decide when it plays.

- [x] F1-04 Colours view
  - Wave: 2 | Depends on: F1-01 | Review: alone
  - Requirements: AV-10 | Tests: e2e/colours.spec.ts (green after F1-06)
  - Reads: UI-SPEC.md "Colours", "Building blocks", "Views" (Start, Colours); ARCHITECTURE.md "Browser app" (`screens/`); EXPERIMENTS.md E11
  - Size: ~140 lines in 3 files
  - Adjusts: -
  - [x] Add `src/app/screens/colours.ts`: overlay "Colours", one button per palette with its name and a synchronously drawn preview (six rings, each filled with one colour, with `buildSprites`), white 2 px outline and `aria-pressed` on the chosen one, choosing keeps the view open, button "Back".
  - [x] Add the "Colours" button to `src/app/screens/start.ts` (`onColours` as new last parameter) and the styles to `src/app/style.css`.

- [x] F1-05 How to play pages with pictures
  - Wave: 3 | Depends on: F1-01, F1-04 (style.css) | Review: alone
  - Requirements: UI-07, UI-08, DOC-04 | Tests: src/app/screens/howtoplay.test.ts, e2e/howtoplay.spec.ts, src/docs.test.ts
  - Reads: UI-SPEC.md "Views" (How to play), "Board", "Building blocks"; SPEC.md "Game rules in numbers", "Manual test with a test person"; ARCHITECTURE.md "Browser app" (`screens/howtoplay.ts`); DECISIONS "How to play as short pages with pictures", "How to play has no heading"; EXPERIMENTS.md E11
  - Size: ~380 lines in 5 files
  - Adjusts: src/docs.test.ts DOC_04 and e2e/howtoplay.spec.ts UI_03 use `howToPlayPages` instead of `howToPlayText` (all lines of all pages in order, the sentence first); what they check stays.
  - [x] Replace `howToPlayText` with `howToPlayPages` in `src/app/screens/howtoplay.ts`: eight pages of at most three lines, numbers from the tuning file; `showHowToPlay` shows one page at a time with its picture, page dots, "Back"/"Next"/"Done", a horizontal swipe turns the page, always opens on page 1.
  - [x] Add `src/app/render/pictures.ts`: the eight still pictures drawn synchronously with the board's sprites in the chosen palette (the flight as a faint trail); styles in `src/app/style.css`.
  - [x] Adjust DOC_04 and UI_03 as listed under Adjusts.

- [x] F1-06 App wiring: palette, Colours, Menu on pause, music modes
  - Wave: 4 | Depends on: F1-02, F1-03, F1-04, F1-05 | Review: alone
  - Requirements: UI-06, AV-07, AV-08, AV-10 | Tests: e2e/pause.spec.ts, e2e/colours.spec.ts, e2e/howtoplay.spec.ts
  - Reads: UI-SPEC.md "Views"; SPEC.md "Sound"; ARCHITECTURE.md "Browser app", "Flows", "Save format"; DECISIONS "Menu button on the pause screen discards the game", "One mute button and audio unlock", "Extra save points and paused frame loop"; F1 CONTEXT.md
  - Size: ~130 lines in 2 files
  - Adjusts: -
  - [x] Add "Menu" to `src/app/screens/pause.ts` (`onMenu`); in `src/app/main.ts` it stops the music, calls `clearSave()`, leaves the best score alone and shows the start screen.
  - [x] In `src/app/main.ts`: load the palette at boot and pass it to board, "How to play" and "Colours"; choosing saves it and calls `setPalette`; menu loop on start, Colours and How to play from the start screen, game loop on play, `setUrgent` from the frame loop when the timer is below a third of the level's full time; one document `pointerup` listener unlocks the audio instead of the click and canvas listeners.

- [x] F1-07 Documentation
  - Wave: 5 | Depends on: F1-06 | Review: alone
  - Requirements: DOC-01, DOC-02, DOC-03, DOC-04 | Tests: src/docs.test.ts
  - Reads: SPEC.md "Documentation"; README.md; this PLAN.md "Interfaces"
  - Size: ~60 lines in 1 file
  - Adjusts: -
  - [x] Update README.md: "How to play" (Pause "Menu", "Colours" and the three palettes, the paged "How to play", menu and game music) and "Architecture" (`render/palettes.ts`, `render/pictures.ts`, `screens/colours.ts`, the optional `palette` in the settings key); numbers only from the tuning file.

Plans for the findings from manual testing:

- [x] F1-08 Cleaner scores like a cleared ring
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: SCORE-03, UI-07, DOC-04 | Tests: src/core/game.test.ts (SCORE_03), src/app/screens/howtoplay.test.ts, src/docs.test.ts, sim/checks.test.ts
  - Reads: REQUIREMENTS.md SCORE-02, SCORE-03; SPEC.md "Game rules in numbers" (Score, Combo, Cleaner), "Simulation"; UI-SPEC.md "Views" (How to play page 7); DECISIONS "Cleaner scores like a cleared ring", "Sound event mapping"; this PLAN.md "Interfaces"
  - Size: ~40 lines in 2 files, plus the regenerated sim/report.md
  - Adjusts: - (SCORE_03 in src/core/game.test.ts contradicts the changed SCORE-03 and is rewritten by the test writer from TESTS.md before this plan)
  - [x] In `src/core/game.ts` `clean()`: a ring with at least one segment counts as cleared: combo by `nextCombo` (+1, capped), `longestCombo`, points by `clearPoints` with the multiplier of the level before any level-up, single-colour (with `singleColourRings` and the returned discard up to the maximum) only for a full ring; no placement points; an empty ring keeps score and combo; update the function comment.
  - [x] Page 7 of `howToPlayPages` in `src/app/screens/howtoplay.ts`: replace "It scores no points." by a line saying the cleaner scores the ring like a cleared ring and raises the combo (at most three lines, no number outside the tuning file).
  - [x] Run `npm test` (simulation checks included) and `npm run sim` to regenerate `sim/report.md`; if a check SIM-02 to SIM-06 fails, stop and report the measured values (no tuning change in this plan).

- [x] F1-09 Chiptune-arcade music loops
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: AV-08, AV-09 | Tests: src/app/audio/music.test.ts (AV_08)
  - Reads: SPEC.md "Sound"; ARCHITECTURE.md "Browser app" (`audio/`); DECISIONS "Chiptune music, menu loop on pause and game over, silence in the background", "Music loop and mix", "F1 music layer names"; EXPERIMENTS.md E9; this PLAN.md "Interfaces"
  - Size: ~220 lines in 1 file
  - Adjusts: - (AV_08 in src/app/audio/music.test.ts contradicts the changed AV-08 tempo range and is rewritten by the test writer from TESTS.md before this plan)
  - [x] In `src/app/audio/music.ts`: `tempoFor` from 120 at level 1 to 140 at level 12; progression Am-G-F-E (E major); game loop of SPEC.md "Sound": short pitch-dropping kick on every beat, noise snare on 2 and 4, triangle bass in eighths, square arpeggio in eighths; layers `hihat` (noise on the off-sixteenths, from 4), `arp2` (higher square arpeggio, from 7), `pulseBass` (main arpeggio and bass in sixteenths, from 10); the urgent tick a short high square blip on every sixteenth; no sawtooth and no pads anywhere.
  - [x] Menu loop in the same file: about 90 bpm, slow square arpeggio in eighths and triangle bass on the beat, no percussion; scheduler, lookahead, bus gain and `Music` interface unchanged; update the header comment.

- [x] F1-10 Menu loop on pause and game over, silence in the background
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: AV-07 | Tests: - (manual; existing e2e/sound.spec.ts, e2e/pause.spec.ts, e2e/save.spec.ts must stay green)
  - Reads: SPEC.md "Sound"; ARCHITECTURE.md "Browser app" (`audio/`, Lifecycle), "Flows"; DECISIONS "Chiptune music, menu loop on pause and game over, silence in the background", "Sound plays only on a running context", "One mute button and audio unlock"; EXPERIMENTS.md E9, E10; this PLAN.md "Interfaces"
  - Size: ~70 lines in 2 files
  - Adjusts: -
  - [x] In `src/app/audio/index.ts`: `syncMusic` treats the page as hidden when the flag says so or `document.visibilityState` is "hidden" (guarded for a missing `document`); `setVisible(false)` stops the sequencer and calls `ctx.suspend()` (guarded, never throws), so notes already scheduled fall silent too; `setVisible(true)` resumes and the wanted loop restarts from bar 1 once the context runs; a state change while hidden never starts music.
  - [x] In `src/app/main.ts`: `visibilitychange` calls `sound.setVisible` before `pauseGame`, `pagehide` calls `sound.setVisible(false)` before `pauseGame`; `toPause` (pause button, background, restored save, "Back" from "How to play") and `finishGame` ask for the menu loop (`startMenuMusic`) and `pauseGame`, `finishGame` and `abandonGame` no longer call `stopMusic`, so "Menu" keeps the menu loop running; "Resume", "New game" and "Again" keep starting the game loop from bar 1.
  - [x] Run `npx vitest run src/app` and `npm run e2e -- e2e/sound.spec.ts e2e/pause.spec.ts e2e/save.spec.ts`.

- [x] F1-11 Documentation
  - Wave: 2 | Depends on: F1-08, F1-09, F1-10 | Review: alone
  - Requirements: DOC-01, DOC-02, DOC-03, DOC-04 | Tests: src/docs.test.ts
  - Reads: SPEC.md "Documentation", "Sound", "Game rules in numbers" (Cleaner, Combo); README.md "How to play" (Rings, score and combo; Joker and cleaner; Sound), "Simulation", "Architecture"; sim/report.md
  - Size: ~40 lines in 1 file
  - Adjusts: -
  - [x] Update README.md: the cleaner scores like a cleared ring and raises the combo (an empty ring scores nothing, keeps the combo); combo text; "Sound": chiptune-arcade menu and game music, menu loop also on pause and game over, no music while the page is in the background, game music back on "Resume" and "Again"; no bpm figures in "How to play" (DOC-02 allows only tuning numbers); the sample output under "Simulation" and the "Architecture" music sentence follow `sim/report.md` and the new loops.

Plans for the findings of the second check:

- [x] F1-12 No playback audio session
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: AV-07 | Tests: - (manual on the iPhone; existing e2e/sound.spec.ts must stay green)
  - Reads: SPEC.md "Sound"; DECISIONS "No playback audio session", "F1 iPhone background music fix"; this PLAN.md "Interfaces"
  - Size: ~15 lines in 1 file
  - Adjusts: -
  - [x] In `src/app/audio/index.ts`: remove `setPlaybackSession` and its call in the first `unlock()`, so the game sets no `navigator.audioSession.type`; update the `unlock` comment; the visibility handling of F1-10 stays as it is.
  - [x] Run `npx vitest run src/app` and `npm run e2e -- e2e/sound.spec.ts`.

- [x] F1-13 Bass octave jumps instead of the hi-hat
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: AV-08, AV-09 | Tests: src/app/audio/music.test.ts (AV_08)
  - Reads: SPEC.md "Sound"; ARCHITECTURE.md "Browser app" (`audio/`); DECISIONS "Bass octave jumps instead of the hi-hat"; this PLAN.md "Interfaces"
  - Size: ~40 lines in 1 file
  - Adjusts: - (AV_08 in src/app/audio/music.test.ts uses the old layer names and is rewritten by the test writer from TESTS.md before this plan)
  - [x] In `src/app/audio/music.ts`: `MusicLayer = "bassOctaves" | "arp2" | "fastArp"` from levels 4, 7, 10; without `bassOctaves` the triangle bass plays in eighths as now, with it in sixteenths alternating root and octave on every sixteenth; `fastArp` doubles only the main square arpeggio (ARP16); the noise hi-hat goes; kick, snare, `arp2`, urgent tick, menu loop, tempo and scheduler unchanged; update the header and layer comments.

- [x] F1-14 Documentation
  - Wave: 2 | Depends on: F1-12, F1-13 | Review: alone
  - Requirements: DOC-01, DOC-02, DOC-03 | Tests: src/docs.test.ts (stays green)
  - Reads: SPEC.md "Documentation", "Sound"; README.md "How to play" (Sound), "Architecture" (audio sentence)
  - Size: ~5 lines in 1 file
  - Adjusts: -
  - [x] Update README.md "Sound": on an iPhone the silent switch mutes the game like other web pages, and the sound stops when Safari goes to the background; the music sentences stay general (no layer names, no bpm figures); check the "Architecture" audio sentence still fits.

Plans for the finding of the third check:

- [x] F1-15 Fresh audio context after the background
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: AV-07 | Tests: - (manual on the iPhone; existing e2e/sound.spec.ts and e2e/save.spec.ts must stay green)
  - Reads: SPEC.md "Sound"; DECISIONS "Fresh audio context after the background", "No playback audio session"; ARCHITECTURE.md "Browser app" (`audio/`)
  - Size: ~40 lines in 2 files
  - Adjusts: -
  - [x] In `src/app/audio/index.ts`: `setVisible(false)` stops the music, then closes the context (`close()`, errors ignored) and drops the engine, remembering that sound had been started; `setVisible(true)` and every `unlock()` with no engine after that create a fresh engine (context, master gain at the current mute setting, effects, music) and resume it, so the wanted loop restarts once it runs; `unlock()` with an engine whose context is not `running` (`interrupted` included) also replaces it with a fresh one instead of waiting on `suspend()`; Web Audio that fails stays silent as now; update the interface comments.
  - [x] In `src/app/main.ts`: on `pageshow` call `sound.setVisible(document.visibilityState === "visible")`, so a page restored without `visibilitychange` does not stay silent; run `npx vitest run src/app`, `npm run e2e -- e2e/sound.spec.ts e2e/save.spec.ts e2e/pause.spec.ts`.

Plans for the finding of the fourth check:

- [x] F1-16 Swipe tolerance
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: MOVE-12, MOVE-11 | Tests: src/app/gesture.test.ts (MOVE_12); e2e/game.spec.ts (MOVE_11) stays green
  - Reads: REQUIREMENTS.md MOVE-11, MOVE-12; SPEC.md "Rules and numbers" (Gesture); ARCHITECTURE.md "Layout and gestures", Tuning; DECISIONS "Swipe tolerance"
  - Size: ~30 lines in 3 files
  - Adjusts: -
  - [x] Add `swipeMinSpeed: 0.3` to `Tuning`/`TUNING` in `src/core/tuning.ts`; in `src/app/gesture.ts` export `Gesture` and make `classifyGesture(g, tuning)` return "swipe" only when the distance is at least `swipeMinPx`, `sameRing` is false and distance / max(durationMs, 1) is at least `swipeMinSpeed`, otherwise "tap".
  - [x] In `src/app/input.ts`: keep the pointer-down time (`e.timeStamp`); on pointer up pass `durationMs` and `sameRing` (down ring not null and `ringAt` of the up point equals it) to `classifyGesture`; a tap still goes to the ring under the touch-down point. Run `npx vitest run src/app src/core` and `npm run e2e -- -g "MOVE_11"`.

- [x] F1-17 Documentation
  - Wave: 2 | Depends on: F1-16 | Review: alone
  - Requirements: DOC-01, DOC-02 | Tests: src/docs.test.ts (stays green)
  - Reads: SPEC.md "Documentation", "Rules and numbers" (Gesture); README.md "How to play"
  - Size: ~5 lines in 1 file
  - Adjusts: -
  - [x] Update README.md "How to play" Swipe bullet: a quick drag of 30 px or more that does not end on the ring it started on; a slow slide or one that stays in the ring counts as a tap.

## Close

- End-to-end: all tests (last phase of milestone 1), `npm run e2e` at 22a5898: 30 passed. Unit 224 passed, lint and typecheck green.
- Verifier: no blockers, no architecture differences.
- Manual checks in CHECKS.md: AV-11, AV-01 (re-check), AV-07, AV-09, UI-08.
- Findings from manual testing (F1-08 to F1-11): `npm run e2e` (all, milestone close) at 3b98a97: 30 passed; unit 227 passed, lint and typecheck green; verifier: no blockers, no architecture differences. AV-07 and AV-09 are asked again.
- Second findings (F1-12 to F1-14): `npm run e2e` (all, milestone close) at 01fd912: 30 passed; unit 227 passed, lint and typecheck green; verifier: no blockers, no architecture differences. AV-07 and AV-09 are asked again.
- Third finding (F1-15): `npm run e2e` (all, milestone close) at 93ac19a: 30 passed; unit 227 passed, lint and typecheck green; verifier: one documentation blocker (README "Architecture" still said the context is suspended) fixed, ARCHITECTURE "Flows / Background" and the young-context exception written into ARCHITECTURE, SPEC and DECISIONS. AV-07 and AV-09 are asked again.
- Fourth finding (F1-16, F1-17): `npm run e2e` (all, milestone close) at 3370904: 30 passed; unit 275 passed, lint, typecheck and simulation green; verifier: one README wording blocker (discard sentence order) fixed, no architecture differences. AV-07 and AV-09 fit (2026-12-04); F1 closed.
