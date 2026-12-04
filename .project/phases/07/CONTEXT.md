# CONTEXT: phase 07 Settings view

Assumptions (accepted without a reply, OPTIONS.md "Accept assumptions: yes"):

- Turning "Music" back on in Settings starts the menu music at once unless the speaker button muted everything; turning it off stops the music at once.
- "Sound effects" off makes no audible difference in the menus (they have no effects); it shows once a game runs.
- Settings opened from the pause screen keeps the board hidden; a palette chosen there shows on the board after "Resume".
- In this phase the Settings view holds only the palettes and the switches "Music" and "Sound effects"; the other two come in phase 08.
- An unreadable stored music or sound-effects value counts as on; mute and palette are kept.
- README.md says "Settings" instead of "Colours" and describes the two switches; the palette screenshot stays and is not retaken.

Technical choices:

- `storage.ts` gets the full `Settings` type of ARCHITECTURE.md now, `reducedEffects` and `vibration` included.
- `saveSettings(patch)` merges into the stored object and writes only fields that were set, never defaults; v1.0.0 objects stay as they are, and the exact-equality checks in AV_05_Remembered and AV_10 still hold.
- `loadMuted`, `saveMuted`, `loadPalette`, `savePalette` stay as wrappers; an invalid optional field reads as its default without dropping the object.
- `audio/index.ts`: music off joins the `syncMusic` condition; effects off makes `play()` return early; the master gain stays the mute only.
- The music bus stays the first node connected to the master and effects keep connecting per-voice envelopes straight to the master (E15 probe).
- `screens/settings.ts` replaces `screens/colours.ts`, reuses the palette preview and adds `toggle(label, on, onChange)` to `screens/dom.ts` (`<button role="switch">` with `aria-checked`), styled in `style.css`.
- `showStart` takes `onSettings` instead of `onColours`; `PauseActions` gains `onSettings`; "Back" returns through `toStart` or `toPause` in `main.ts`.
- `e2e/colours.spec.ts` becomes `e2e/settings.spec.ts`; AV_10 opens "Settings", what it checks stays.
- `e2e/audio-probe.ts` is extended with the E15 music/effect counts and keeps `readMaster`.
- AV-13's audio part is proved in mobile-chromium only; view, switch state and persistence is a `@webkit` test.
- "No music" is 0 new music starts while the audio clock advances 0.5 s and at least 10 frames pass, paired with the same window giving starts while music is on; "music plays" is polled with a deadline of about 3 s; counts are compared as differences.
