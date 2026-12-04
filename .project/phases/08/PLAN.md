# Phase 08: Effects and vibration

## Interfaces

```ts
// src/app/render/sprites.ts
export interface Sprites {
  // ...existing fields
  /** False: built without shadowBlur (reduced effects). */
  glow: boolean;
}
/** `glow` false draws every shape without shadowBlur; appended, default true. */
export function buildSprites(l: Layout, dpr: number, palette: PaletteId, glow?: boolean): Sprites;

// src/app/render/board.ts
/** On: sprites without glow and the timer arc without its glow layers, from the next frame. */
export function setReducedEffects(on: boolean): void;
// drawBoard keeps its signature; it fills the background, then translates by
// anims.offset(now) for everything else it draws.

// src/app/render/pictures.ts
export function drawHowToPicture(
  canvas: HTMLCanvasElement,
  topic: HowToTopic,
  palette: PaletteId,
  reduced?: boolean, // appended, default false
): void;

// src/app/screens/howtoplay.ts
export function showHowToPlay(
  root: HTMLElement,
  onBack: () => void,
  palette: PaletteId,
  reduced?: boolean, // appended, default false
): () => void;

// src/app/render/animations.ts (Animations gains)
export interface Animations {
  // push, active, draw, clear as before
  /**
   * On: push keeps only the mis-tap red flash (without the ring shaking) and the red
   * centre flash of a lost piece; flight, burst, discard flight, score pop-up and board
   * shake are not added. setReduced(true) also clears the running list.
   */
  setReduced(on: boolean): void;
  /** Board shake at `now` in CSS px; { dx: 0, dy: 0 } when no shake runs. */
  offset(now: number): { dx: number; dy: number };
}

// src/app/haptics.ts (new)
/** SPEC.md "Settings and effects"; values in ms as passed to navigator.vibrate. */
export const VIBRATION: {
  readonly mistap: readonly number[]; // [40]
  readonly cleared: readonly number[]; // [25]
  readonly singleColour: readonly number[]; // [25, 50, 25]
  readonly lifeLost: readonly number[]; // [150]
};
export interface Haptics {
  /** typeof navigator.vibrate === "function" at creation. */
  readonly supported: boolean;
  setEnabled(on: boolean): void;
  /**
   * At most one navigator.vibrate call per step: lifeLost before a single-colour
   * ringCleared before a ringCleared before a mistap. Never throws.
   */
  play(events: readonly GameEvent[]): void;
}
export function createHaptics(enabled: boolean): Haptics;

// src/app/screens/settings.ts
export interface SettingsActions {
  onPalette(id: PaletteId): void;
  onMusic(on: boolean): void;
  onEffects(on: boolean): void;
  onReducedEffects(on: boolean): void;
  onVibration(on: boolean): void;
  onBack(): void;
}
/** Labels of the switches in view order; "Vibration" only when `canVibrate`. */
export function switchLabels(canVibrate: boolean): string[];
/** `settings.reducedEffects` null shows as off; main.ts passes the resolved value. */
export function showSettings(
  root: HTMLElement,
  settings: Settings,
  actions: SettingsActions,
  canVibrate?: boolean, // appended, default false
): () => void;
```

## Plans

- [x] 08-01 Drawing without glow
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: AV-06 (no glow) | Tests: e2e/effects.spec.ts (runs after 08-04)
  - Reads: REQUIREMENTS AV-06; SPEC "Settings and effects"; UI-SPEC "Board"
    (Reduced effects); ARCHITECTURE "Browser app" (`render/`, `screens/`
    how to play); DECISIONS "Glow sprites and timer glow"; EXPERIMENTS E11,
    E16; phases/08/CONTEXT.md
  - Size: ~90 lines in 4 files
  - Adjusts: -
  - [x] In `src/app/render/sprites.ts` add the appended `glow` flag to
    `buildSprites` and the `glow` field of `Sprites`; without glow no
    shadowBlur is set and the sprite padding may shrink. In
    `src/app/render/board.ts` add `setReducedEffects(on)`: the sprite cache
    keys on the flag as well, and `drawTimer` skips its `TIMER_GLOW` layers
    while it is on (the sharp arc stays).
  - [x] Append `reduced` to `drawHowToPicture` in
    `src/app/render/pictures.ts` and to `showHowToPlay` in
    `src/app/screens/howtoplay.ts`, passing it on to `buildSprites`. Run
    `npm run typecheck`, `npx vitest run src/app` and
    `npm run e2e -- -g "AV_10|UI_07"`.

- [x] 08-02 Vibration
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: AV-14 | Tests: src/app/haptics.test.ts
  - Reads: REQUIREMENTS AV-14; SPEC "Settings and effects"; ARCHITECTURE
    "Browser app" (`haptics.ts`); EXPERIMENTS E12; phases/08/RESEARCH.md
    "Vibration API"; phases/08/CONTEXT.md
  - Size: ~70 lines in 1 file
  - Adjusts: -
  - [x] Create `src/app/haptics.ts` as in Interfaces: `supported` from
    `typeof navigator !== "undefined" && typeof navigator.vibrate ===
    "function"`; `play` picks one pattern per step by the priority, passes a
    fresh array of non-negative integers to a single `navigator.vibrate`
    call inside try/catch and ignores the result; nothing when disabled or
    unsupported; `lifeLost` with `livesLeft` 0 vibrates too. Run
    `npx vitest run src/app/haptics.test.ts`.

- [x] 08-03 Bigger effects and reduced animations
  - Wave: 2 | Depends on: 08-01 | Review: alone
  - Requirements: AV-06 (no animations), AV-15 | Tests: src/app/render/animations.test.ts
  - Reads: REQUIREMENTS AV-06, AV-15; SPEC "Settings and effects"; UI-SPEC
    "Colours", "Board" (Animations, Reduced effects); ARCHITECTURE "Browser
    app" (`render/`); DECISIONS "Animations drawn over the state"; EXPERIMENTS
    E16; phases/08/CONTEXT.md
  - Size: ~200 lines in 2 files
  - Adjusts: -
  - [x] In `src/app/render/animations.ts`: `CLEAR_MS` 400; every cleared
    ring flashes white, a single-colour ring also in its ring's colour, then
    bursts outwards; a score pop-up per `ringCleared` with `points > 0`
    ("+<points>", single-colour "+<points> ×3", 20 px bold, white with a
    glow of layered translucent strokes plus `fillText`, no shadowBlur),
    rising 40 CSS px from the ring centre and fading over 700 ms; a board
    shake per `lifeLost`, 250 ms, amplitude `(1 − p) × 6` CSS px, largest at
    p = 0, returned by `offset(now)`; `setReduced(on)` as in Interfaces (the
    reduced mis-tap draws the red flash at the ring centre without jiggle).
    Nothing blocks input.
  - [x] In `src/app/render/board.ts` `drawBoard` translates by
    `anims.offset(now)` after the background fill, for outlines, pieces,
    animations and timer arc alike. Run `npm run typecheck`,
    `npx vitest run src/app/render` and `npm run e2e -- -g "UI_01|UI_02|AV_10"`.

- [x] 08-04 Settings switches and wiring
  - Wave: 3 | Depends on: 08-01, 08-02, 08-03 | Review: alone
  - Requirements: AV-06, AV-14 | Tests: e2e/settings.spec.ts, e2e/effects.spec.ts, src/app/screens/settings.test.ts, src/app/storage.test.ts
  - Reads: REQUIREMENTS AV-06, AV-12, AV-14; SPEC "Settings and effects";
    UI-SPEC "Building blocks" (Switch), "Views" (Settings); ARCHITECTURE
    "Browser app" (`main.ts`, `screens/`, `storage.ts`, `haptics.ts`), "Save
    format"; DECISIONS "Phase 07 settings wiring", "Settings view layout and
    state"; EXPERIMENTS E12, E16; phases/08/CONTEXT.md
  - Size: ~120 lines in 2 files
  - Adjusts: -
  - [x] In `src/app/screens/settings.ts` add `switchLabels` and the switches
    "Reduced effects" and "Vibration" after "Sound effects" (Vibration only
    when `canVibrate`), the two new actions and the appended `canVibrate`;
    the palette previews draw without glow when `settings.reducedEffects`
    is true.
  - [x] In `src/app/main.ts`: at boot set the live
    `settings.reducedEffects` to `stored ?? matchMedia("(prefers-reduced-motion:
    reduce)").matches` without saving; apply it through `setReducedEffects`
    and `anims.setReduced`; create `createHaptics(settings.vibration)` and
    call `haptics.play(events)` next to `sound.play` in `apply`; pass
    `reduced` to `showHowToPlay` and `haptics.supported` to `showSettings`;
    the new handlers save an explicit boolean through `saveSettings`, apply
    at once and redraw. Run `npm run typecheck`, `npx vitest run src/app`
    and `npm run e2e -- -g "AV_06|AV_10|AV_12|AV_13|UI_03|UI_07"`.

- [ ] 08-05 Documentation
  - Wave: 4 | Depends on: 08-04 | Review: alone
  - Requirements: DOC-01, DOC-02, DOC-03, DOC-04 | Tests: src/docs.test.ts
  - Reads: REQUIREMENTS DOC; SPEC "Documentation", "Settings and effects";
    phases/08/CONTEXT.md (README assumption); README.md "Settings", "Tests"
  - Size: ~40 lines in 2 files
  - Adjusts: -
  - [ ] In `README.md` "Settings" describe "Reduced effects" (follows the
    device's reduced-motion setting until set, what it leaves out) and
    "Vibration" (on by default, only where the device can vibrate, not
    affected by the speaker button); mention the stronger clear burst, the
    score pop-up and the board shake where the game look is described; add
    `e2e/effects.spec.ts`, `src/app/haptics.test.ts` and
    `src/app/render/animations.test.ts` to the developer section.
  - [ ] Retake `docs/screenshots/settings.png` (same size and framing as
    before) so it shows the four switches, and update its alt text. Run
    `npx vitest run src/docs.test.ts`.
