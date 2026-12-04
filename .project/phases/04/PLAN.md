# Phase 04: Neon look and sound

## Interfaces

The rules core is unchanged (no new inputs or events, no save format change
beyond the `neon-pounce:settings` key ARCHITECTURE.md already defines). New
and changed app interfaces:

```ts
// src/app/audio/music.ts (04-02): the synthwave loop, standalone
export interface Music {
  /** Starts the loop at the tempo of `level`; scheduling starts at ctx.currentTime. */
  start(level: number): void;
  /** Changes the tempo from the next bar on; no-op when stopped. */
  setLevel(level: number): void;
  /** Stops the scheduler timer and every voice it started; safe when stopped. */
  stop(): void;
  readonly playing: boolean;
}
/** Beats per minute: 110 at level 1 rising linearly to 130 at level 12, 130 beyond. */
export function tempoFor(level: number): number;
/**
 * Bass, arpeggio, pad and drums synthesised with oscillators and noise into `out`
 * through a music gain quieter than the effects. A timer about every 25 ms schedules
 * every note that starts before ctx.currentTime + about 100 ms (lookahead, never one
 * note per tick, E9); audio time never drives game logic.
 */
export function createMusic(ctx: BaseAudioContext, out: AudioNode): Music;

// src/app/audio/index.ts (04-04): the only audio entry point of the app
export interface Sound {
  /**
   * Call synchronously inside a user gesture handler (canvas pointerup, button click).
   * First call: sets navigator.audioSession.type = "playback" if present (feature check,
   * try/catch), creates the AudioContext and the master GainNode (the last node before
   * destination) and calls resume(). Later calls: resume() when the state is not
   * "running"; a context left "interrupted" gets suspend() then resume().
   * Missing or throwing constructor, rejected promises: no sound, never throws.
   */
  unlock(): void;
  /**
   * Master gain: gain.cancelScheduledValues(ctx.currentTime), then gain.value = 0 (muted)
   * or 1 (unmuted), effective at once (E9). Muting stops the music; unmuting restarts it
   * when a game's music was requested. Works, and remembers the value, without a context.
   */
  setMuted(muted: boolean): void;
  /** One effect per event of one step, mapping below; nothing while muted or without context. */
  play(events: readonly GameEvent[]): void;
  /** Music for a running game; starts as soon as the context runs and sound is on. */
  startMusic(level: number): void;
  setLevel(level: number): void;
  stopMusic(): void;
  /** Hidden: stop the music scheduler. Visible: try resume() (errors caught), restart music if requested. */
  setVisible(visible: boolean): void;
}
export function createSound(muted: boolean): Sound;
```

Event to effect mapping in `play` (CONTEXT.md): `placed` placement (joker
too); `mistap` mis-tap; `discarded` and `gaveUp` discard; `ringCleared`
with `singleColour` the single-colour sound instead of the clear sound,
otherwise the clear sound pitched up with `combo` (byCleaner: combo
unchanged pitch); `cleaned` on an empty ring the clear sound (a filled ring
plays it through its `ringCleared`); `lifeLost` with `livesLeft > 0` life
lost; `gameOver` game over (replaces the life-lost sound of the last life).
`levelUp`, `discardReturned`, `spawned`, `timeout`, `paused`, `resumed`:
none.

```ts
// src/app/storage.ts (04-05)
export const SETTINGS_KEY = "neon-pounce:settings";
/** Stored mute setting; false when absent or unusable (an unusable value is removed). */
export function loadMuted(): boolean;
/** Stores { format: 1, muted }; storage failures are ignored. */
export function saveMuted(muted: boolean): void;

// src/app/screens/dom.ts (04-05): icon button of UI-SPEC.md, 44 × 44 px, 24 px line icon
export interface MuteButton { node: HTMLButtonElement; set(muted: boolean): void; }
/** <button aria-label="Mute" aria-pressed="true|false">, speaker icon, crossed out while muted. */
export function muteButton(muted: boolean, onToggle: () => void): MuteButton;

// src/app/screens/start.ts, hud.ts (04-05): both take the mute button to show
export function showStart(root: HTMLElement, best: number, onPlay: () => void, mute: MuteButton): () => void;
export function mountHud(root: HTMLElement, mute: MuteButton): Hud;

// src/app/input.ts (04-03): swipe vector for the discard direction; core Input unchanged
export interface Swipe { dx: number; dy: number; }   // CSS px from pointer down to up
export function attachInput(
  canvas: HTMLCanvasElement,
  getLayout: () => Layout | null,
  onInput: (input: Input, swipe?: Swipe) => void,
): void;

// src/app/render/board.ts (04-01, 04-03)
/** Backing store at CSS size × min(devicePixelRatio, 2); rebuilds the glow sprites. */
export function resizeCanvas(canvas: HTMLCanvasElement, width: number, height: number): void;
/** 04-01: drawBoard(canvas, l, state); 04-03 adds the animations and the frame time. */
export function drawBoard(canvas: HTMLCanvasElement, l: Layout, state: GameState, anims: Animations, now: number): void;

// src/app/render/sprites.ts (04-01)
/** Glow sprites built once per layout and pixel ratio with shadowBlur on plain canvases (no ctx.filter). */
export function buildSprites(l: Layout, dpr: number): Sprites;

// src/app/render/animations.ts (04-03)
export interface Animations {
  /** Adds the animations of one step; `before` is the state the step started from. */
  push(events: readonly GameEvent[], before: GameState, now: number, swipe?: Swipe): void;
  /** True while any animation still runs at `now` (the frame loop keeps drawing). */
  active(now: number): boolean;
  draw(ctx: CanvasRenderingContext2D, l: Layout, sprites: Sprites, now: number): void;
  clear(): void;
}
export function createAnimations(): Animations;
```

`now` is the `requestAnimationFrame` timestamp (or `performance.now()` for
input outside a frame). Animations: placement flies the wedge from centre to
slot in 120 ms; mis-tap shakes the tapped ring and flashes it red 150 ms;
ring clear bursts outwards 300 ms in the segments' colours, single-colour
with a white flash first, cleaner without the flash; discard and give-up fly
the piece off in the swipe direction (right when no vector) in 150 ms;
timeout and give-up flash the centre disc red 150 ms. None changes the state
or delays input.

## Plans

- [x] 04-01 Renderer: neon glow
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: AV-01, AV-02 | Tests: - (manual)
  - Reads: UI-SPEC "Colours", "Board"; SPEC "Stack" (rendering); ARCHITECTURE "Browser app" (render/); RESEARCH.md "Canvas glow pre-rendering"; DECISIONS "Flat timer arc just outside the centre disc", "Joker wedge star in background colour"; CONTEXT.md; this plan's Interfaces
  - Size: ~260 lines in 2 files
  - Adjusts: -
  - [x] `src/app/render/sprites.ts`: `buildSprites` with one glowing filled-wedge sprite per palette colour and one white joker wedge with its star, the glowing centre wedge per colour, the joker star and the cleaner symbol, each on a snug plain canvas at the capped pixel ratio using `shadowBlur` only while building; empty ring outlines stay without glow
  - [x] `src/app/render/board.ts`: cap the pixel ratio at 2 in `resizeCanvas` and rebuild sprites on resize; draw slots, centre piece and bonus symbols with `drawImage` of the sprites (rotation by `setTransform`, `lighter` composite set once per frame); timer arc glow from two or three layered translucent strokes under the sharp arc, red below 1 s; no `shadowBlur` or `filter` in the frame path

- [x] 04-02 Audio: synthwave music
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: AV-03 | Tests: - (manual)
  - Reads: SPEC "Sound"; RESEARCH.md "Web Audio on phones" section 4; E9 (consequences); CONTEXT.md (tempo 110 to 130, music quieter than effects); this plan's Interfaces
  - Size: ~200 lines in 1 file
  - Adjusts: -
  - [x] `src/app/audio/music.ts`: `tempoFor` and `createMusic` with a looping pattern of bass, arpeggio, pad and drums in one minor key (oscillators, filtered noise for drums), a lookahead scheduler on `ctx.currentTime`, tempo change at the next bar, `stop()` clearing the timer and stopping started voices

- [x] 04-03 Renderer: animations and swipe direction
  - Wave: 2 | Depends on: 04-01 | Review: alone
  - Requirements: AV-01 | Tests: - (manual)
  - Reads: UI-SPEC "Board" (animations), "Colours" (danger, success); ARCHITECTURE "Browser app" (render/, input.ts, main.ts), "Flows"; CONTEXT.md; this plan's Interfaces
  - Size: ~280 lines in 4 files
  - Adjusts: -
  - [x] `src/app/render/animations.ts`: `createAnimations` with the animations of the Interfaces, reading colours and positions from the `before` state, drawn with the sprites; `src/app/render/board.ts` draws them after the board and before the timer arc
  - [x] `src/app/input.ts`: pass the swipe vector as the second callback argument; `src/app/main.ts`: keep the state before each step, push the step's events into the animations, pass `now` to `drawBoard`, keep drawing frames while animations run also when the game is not playing, clear them on a new game
  - [x] Run `npm run e2e -- --project mobile-chromium` (every game test draws through the changed renderer and input)

- [x] 04-04 Audio: engine, effects and unlock
  - Wave: 2 | Depends on: 04-02 | Review: alone
  - Requirements: AV-03, AV-04, AV-05 | Tests: - (AV-05 through 04-05)
  - Reads: SPEC "Sound"; ARCHITECTURE "Browser app" (audio/); RESEARCH.md "Web Audio on phones"; E9; CONTEXT.md; this plan's Interfaces (Sound, mapping)
  - Size: ~300 lines in 2 files
  - Adjusts: -
  - [x] `src/app/audio/effects.ts`: seven synthesised one-shots (placement, mis-tap, discard, ring clear with a pitch step per combo, single-colour ring, life lost, game over) into a given output node, louder than the music
  - [x] `src/app/audio/index.ts`: `createSound` with the guarded context, audio session, master gain as the last node before destination, mute by `cancelScheduledValues` plus `gain.value`, the event mapping, music start, stop and tempo through `createMusic`, `setVisible`, and the "interrupted" recovery on the next `unlock`

- [x] 04-05 Mute switch and audio wiring
  - Wave: 3 | Depends on: 04-03, 04-04 | Review: alone
  - Requirements: AV-03, AV-04, AV-05 | Tests: e2e/sound.spec.ts, e2e/audio-probe.ts
  - Reads: UI-SPEC "Building blocks" (icon button, HUD), "Views" (start), "Behaviour" (accessibility); ARCHITECTURE "Browser app", "Save format", "Flows"; DECISIONS "Save format in localStorage", "HUD test ids hold bare numbers, one screen in the DOM"; E9; CONTEXT.md; this plan's Interfaces; TESTS.md
  - Size: ~230 lines in 6 files
  - Adjusts: -
  - [x] `src/app/storage.ts` `loadMuted`/`saveMuted`; `src/app/screens/dom.ts` `muteButton`; the mute button on the start screen (`start.ts`) and at the right end of the HUD (`hud.ts`) within the 48 px row; icon button styles in `src/app/style.css`
  - [x] `src/app/main.ts`: one `Sound` and one mute state loaded at boot; toggling saves, updates every shown button and calls `setMuted`; `unlock` on canvas pointerup and on every button click; `play(events)` after each step; `startMusic` on a new game, `setLevel` on `levelUp`, `stopMusic` at game over and on "Menu"; `visibilitychange` calls `setVisible`
  - [x] Run `npx playwright test e2e/sound.spec.ts` and `npm run e2e -- --project mobile-chromium`, then `npm run e2e -- --project mobile-webkit` (the guard keeps WebKit without Web Audio working)

- [x] 04-06 Documentation
  - Wave: 4 | Depends on: 04-05 | Review: alone
  - Requirements: DOC-01, DOC-02, DOC-03 | Tests: src/docs.test.ts (existing)
  - Reads: SPEC "Documentation", "Sound"; REQUIREMENTS "Documentation"; CONTEXT.md; README.md
  - Size: ~50 lines in 1 file
  - Adjusts: -
  - [x] README.md "How to play" / "Start and game over": music, sound effects and the mute button that is remembered on the device; "Tests": AV-05 checks the sound only in mobile-chromium because Playwright's WebKit on Windows has no Web Audio; "Architecture": `render/` (glow sprites, animations), `audio/` (music, effects, mute) and the `neon-pounce:settings` key

## Close

- Unit suite and lint in full: green (182 tests).
- End-to-end: the phase changed renderer, input and main.ts, which every end-to-end test uses, so all ran. `npm run e2e -- --project mobile-chromium` (8 passed), `--project mobile-webkit` (3 passed) and `npx playwright test e2e/sound.spec.ts` ran green on 723d6ad; since then only README.md and planning documents changed, so they count. `npm run e2e -- --project desktop-chromium` ran green at the close (1 passed).
- Verifier: no blockers, no architecture differences.
- Manual checks AV-01 to AV-04 wait in CHECKS.md; the phase was closed before them (Chain phases: yes, Manual checks: at the end).
