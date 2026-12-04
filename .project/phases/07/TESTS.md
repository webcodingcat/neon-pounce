# Tests: phase 07 Settings view

| Requirement | Behaviour | Level | Test | Plan |
|-------------|-----------|-------|------|------|
| AV-13 | stored settings read and write: nothing stored gives music and effects on; a v1.0.0 object `{format:1, muted}` gives both on and is not rewritten with defaults; saving music off keeps muted and palette and writes only the set fields; an invalid `music` or `effects` value reads as on and keeps muted and palette (table of cases) | unit | src/app/storage.test.ts: Storage/AV_13 | 07-01 |
| AV-10 | "Settings" on the start screen offers Arcade, Candy and Signal with Arcade pressed by default; choosing Candy colours the centre segment in Candy, and the choice survives a reload (existing test moved from e2e/colours.spec.ts, now opened through "Settings") | e2e | e2e/settings.spec.ts: Settings/AV_10 @webkit | 07-03 |
| AV-12 | "Settings" opens from the start screen with the palettes and the switches "Music" and "Sound effects", and "Back" returns to the start screen. It also opens from the pause screen, where "Back" returns to the pause view with the board still hidden | e2e | e2e/settings.spec.ts: Settings/AV_12 @webkit | 07-03 |
| AV-13 | both switches are on by default; switching them off and reloading shows them off, the settings key holds `music: false, effects: false`, and the mute button's state is unchanged | e2e | e2e/settings.spec.ts: Settings/AV_13_Remembered @webkit | 07-03 |
| AV-13 | With "Music" off, no new music voice starts during the E15 window, while a placement in a game still starts effect voices. With "Music" back on, music voices start again before the deadline (mobile-chromium only, E15 probe) | e2e | e2e/sound.spec.ts: Sound/AV_13_Music | 07-03 |
| AV-13 | With "Sound effects" off, a placement starts no effect voice while music voices keep starting (mobile-chromium only, E15 probe) | e2e | e2e/sound.spec.ts: Sound/AV_13_Effects | 07-03 |
| AV-13 | With one switch off, the speaker button sets the master gain to 0 at once and back above 0, and the switches in the Settings view keep their state (mobile-chromium only) | e2e | e2e/sound.spec.ts: Sound/AV_13_Mute | 07-03 |

The existing rows stay as they are:

- `Storage/AV_10` (unit) still holds unchanged.
- `Sound/AV_05_Silence` and `Sound/AV_05_Remembered` still hold. The exact settings objects in `AV_05_Remembered` stay valid because `saveSettings` writes no defaults.
- DOC-01 to DOC-04 keep their tests in `src/docs.test.ts` (`Docs/DOC_01` to `Docs/DOC_04`); 07-04 makes them pass.

## Writers

1. Storage (unit): `src/app/storage.test.ts`, adds `Storage/AV_13`, about 60 lines.
2. Settings and sound (e2e), one writer, in this order:
   1. `e2e/audio-probe.ts`: adds `readVoices` with the E15 classification and keeps `readMaster`, about 80 lines.
   2. `e2e/settings.spec.ts`: moves AV_10 from `e2e/colours.spec.ts`, which it deletes, and adds AV_12 and AV_13_Remembered, about 170 lines.
   3. `e2e/sound.spec.ts`: adds AV_13_Music, AV_13_Effects and AV_13_Mute, about 130 lines.
