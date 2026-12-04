# Phase 07: Settings view

## Interfaces

```ts
// src/app/storage.ts (new exports; loadMuted, saveMuted, loadPalette, savePalette stay)
export type Settings = {
  muted: boolean;
  palette: PaletteId;
  music: boolean;
  effects: boolean;
  /** null: not set, follow the device (used from phase 08). */
  reducedEffects: boolean | null;
  vibration: boolean;
};
/**
 * The stored settings with defaults for every missing or invalid optional field
 * (palette "arcade", music/effects/vibration true, reducedEffects null); an
 * unusable object (no format 1, no boolean muted) is removed and all defaults apply.
 */
export function loadSettings(): Settings;
/**
 * Merges `patch` into the stored object and writes `{ format: 1, ...stored, ...patch }`:
 * only fields that were stored or patched, never defaults (`muted` is written as
 * false if nothing was stored). `reducedEffects: null` removes the field.
 * Storage failures are ignored.
 */
export function saveSettings(patch: Partial<Settings>): void;

// src/app/audio/index.ts (Sound gains; createSound(muted) unchanged)
interface Sound {
  /** Off: no loop plays and nothing is scheduled; on: the wanted loop starts when audible. */
  setMusicOn(on: boolean): void;
  /** Off: play() plays nothing. The master gain stays the mute only. */
  setEffectsOn(on: boolean): void;
}

// src/app/screens/dom.ts
export interface Toggle {
  node: HTMLButtonElement;
  set(on: boolean): void;
}
/** UI-SPEC "Switch": a 48 px row, label left, `<button role="switch" aria-checked>` named by `label`. */
export function toggle(label: string, on: boolean, onChange: (on: boolean) => void): Toggle;

// src/app/screens/settings.ts (replaces screens/colours.ts)
export interface SettingsActions {
  onPalette(id: PaletteId): void;
  onMusic(on: boolean): void;
  onEffects(on: boolean): void;
  onBack(): void;
}
/** Overlay "Settings": heading "Colours" with the palette buttons, switches "Music"
 *  and "Sound effects"; stays open after a change; phase 08 appends its switches. */
export function showSettings(root: HTMLElement, settings: Settings, actions: SettingsActions): () => void;

// src/app/screens/start.ts: last parameter renamed
export function showStart(root, best, onPlay, mute, onHowToPlay, onSettings: () => void): () => void;
// src/app/screens/pause.ts: PauseActions gains
onSettings(): void;

// e2e/audio-probe.ts (test side, E15; readMaster stays)
export interface VoiceCounts { music: number; effect: number; unknown: number; currentTime: number; state: string }
/** null where Web Audio is missing or no master exists yet. */
export function readVoices(page: Page): Promise<VoiceCounts | null>;
```

## Plans

- [ ] 07-01 Settings storage
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: AV-13 (remembered, on by default) | Tests: src/app/storage.test.ts
  - Reads: REQUIREMENTS AV-10, AV-13; SPEC "Settings and effects";
    ARCHITECTURE "Browser app" (`storage.ts`), "Save format"; DECISIONS
    "Settings stay in format 1"; phases/07/CONTEXT.md
  - Size: ~110 lines in 1 file
  - Adjusts: -
  - [ ] In `src/app/storage.ts` add `Settings`, `loadSettings` and
    `saveSettings` as in Interfaces. Keep the validity rule of the object
    (format 1, boolean `muted`). An optional field of the wrong type reads as
    its default and the object stays. Re-implement `loadMuted`, `saveMuted`,
    `loadPalette` and `savePalette` on top of them so that what they write
    stays as before: the AV_10 storage cases keep passing, an unknown stored
    palette string is still kept in place. Run `npx vitest run src/app`.

- [ ] 07-02 Music and effects switches in the sound engine
  - Wave: 1 | Depends on: - | Review: alone
  - Requirements: AV-13 | Tests: e2e/sound.spec.ts
  - Reads: REQUIREMENTS AV-05, AV-13; SPEC "Sound"; ARCHITECTURE "Browser
    app" (`audio/`); DECISIONS "Sound plays only on a running context",
    "AV-05 end-to-end proof"; EXPERIMENTS E9, E15
  - Size: ~40 lines in 1 file
  - Adjusts: -
  - [ ] In `src/app/audio/index.ts` add `setMusicOn` and `setEffectsOn`.
    Music off joins the audible condition in `syncMusic`, so the loop stops
    and nothing is scheduled; switching it back on restarts the wanted loop
    from bar 1. Effects off makes `play()` return early. Mute keeps
    controlling only the master gain and never changes either flag. Keep the
    music bus as the first node connected to the master and the per-voice
    effect envelopes connected straight to the master (E15).

- [ ] 07-03 Settings view and wiring
  - Wave: 2 | Depends on: 07-01, 07-02 | Review: alone
  - Requirements: AV-10, AV-12, AV-13 | Tests: e2e/settings.spec.ts, e2e/sound.spec.ts
  - Reads: REQUIREMENTS AV-10, AV-12, AV-13; UI-SPEC "Building blocks"
    (Switch, Button, Overlay), "Views" (Start, Settings, Pause); SPEC
    "Settings and effects", "Sound"; ARCHITECTURE "Browser app"
    (`screens/`, `main.ts`); EXPERIMENTS E11 (previews draw synchronously);
    phases/07/CONTEXT.md
  - Size: ~260 lines in 7 files
  - Adjusts: e2e/colours.spec.ts (removed; its AV_10 test moves to
    e2e/settings.spec.ts, written by the test writer)
  - [ ] Add `toggle` to `src/app/screens/dom.ts`. Create
    `src/app/screens/settings.ts` from `screens/colours.ts`: title
    "Settings", the small heading "Colours" with the palette buttons and
    their previews, the switches "Music" and "Sound effects", and "Back".
    The overlay scrolls inside itself if the screen is short. Delete
    `screens/colours.ts`. Style the switch and the heading in
    `src/app/style.css`, renaming the `colours-list` class if it no longer
    fits.
  - [ ] Replace "Colours" with "Settings" in `src/app/screens/start.ts`
    (`onSettings`). Add "Settings" to `src/app/screens/pause.ts` between
    "How to play" and "New game". In `src/app/main.ts`, load the settings
    once at boot through `loadSettings` and pass `music` and `effects` to
    the sound. The view's handlers save through `saveSettings` and apply at
    once (palette as before; music and effects through `setMusicOn` and
    `setEffectsOn`). "Back" returns through `toStart` or `toPause`, and the
    board stays hidden when the view is opened from pause. Run
    `npm run typecheck`, `npx vitest run src/app` and
    `npm run e2e -- -g "AV_10|AV_12|AV_13|AV_05|UI_03|UI_06"`.

- [ ] 07-04 Documentation
  - Wave: 3 | Depends on: 07-03 | Review: alone
  - Requirements: DOC-01, DOC-02, DOC-03, DOC-04 | Tests: src/docs.test.ts
  - Reads: REQUIREMENTS DOC; SPEC "Documentation", "Sound", "Settings and
    effects"; phases/07/CONTEXT.md (README assumption); README.md sections
    on the start screen, "Colours", sound, and the e2e list
  - Size: ~40 lines in 1 file
  - Adjusts: -
  - [ ] In `README.md`:
    - Rename "Colours" to "Settings" and say it opens from the start and pause screens.
    - Describe the palettes there and the switches "Music" and "Sound effects": on by default, kept on the device, the speaker button still silencing everything.
    - Replace `e2e/colours.spec.ts` with `e2e/settings.spec.ts` in the developer section and name the new AV-13 checks in `e2e/sound.spec.ts`.
    - Keep the palette screenshot as it is.
    - Run `npx vitest run src/docs.test.ts`.
