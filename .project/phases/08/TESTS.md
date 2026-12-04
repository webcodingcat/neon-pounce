# Tests: phase 08 Effects and vibration

| Requirement | Behaviour | Level | Test | Plan |
|-------------|-----------|-------|------|------|
| AV-06 | With `setReduced(true)` and a fake context, table of events: `placed` draws no sprite (no flight); `mistap` draws the red flash centred on the ring with no horizontal offset in any frame; a single-colour `ringCleared` draws no burst sprite and no text; `discarded` and `gaveUp` draw no flying sprite (the centre red flash stays); `lifeLost` gives `offset` `{0, 0}` throughout. Each case is paired with the same event with reduced effects off, where the flight, jiggle, burst, pop-up text and offset do appear | unit | src/app/render/animations.test.ts: Animations/AV_06 | 08-03 |
| AV-06 | On a device not asking for reduced motion, "Settings" shows the switch "Reduced effects" off; turned on, the settings key holds `reducedEffects: true`, and after a reload the switch is on | e2e | e2e/settings.spec.ts: Settings/AV_06_Switch @webkit | 08-04 |
| AV-06 | With `reducedMotion: "reduce"` and nothing stored, the switch shows on, the board draws without glow (E16 side sample ≤ 8) and the settings key has no `reducedEffects`; the player turns it off, and after a reload it stays off and the board glows while the device still asks for reduced motion | e2e | e2e/effects.spec.ts: Effects/AV_06_FollowsDevice @webkit | 08-04 |
| AV-06 | In a game the E16 side sample beside the centre wedge deviates by at least 30 (glow); after turning "Reduced effects" on from the pause screen and resuming, it deviates by at most 8 | e2e | e2e/effects.spec.ts: Effects/AV_06_Glow @webkit | 08-04 |
| AV-06 | Table of cases by E16, each with reduced effects off (seen) and on (not seen): placement flight one frame after a tap; board shake in the frame of a lost life; score pop-up box between 400 and 650 ms after a clear (mobile-chromium only) | e2e | e2e/effects.spec.ts: Effects/AV_06_Animations | 08-04 |
| AV-14 | With a fake `navigator.vibrate`, table of single events: `mistap` vibrates [40], `ringCleared` [25], single-colour `ringCleared` [25, 50, 25], `lifeLost` [150], `lifeLost` with `livesLeft` 0 [150]; `placed`, `discarded`, `levelUp` alone do not vibrate | unit | src/app/haptics.test.ts: Haptics/AV_14_Patterns | 08-02 |
| AV-14 | One step with two vibrating events makes one call: `mistap` plus `lifeLost` gives [150]; `placed` plus single-colour `ringCleared` gives [25, 50, 25] | unit | src/app/haptics.test.ts: Haptics/AV_14_OneVibration | 08-02 |
| AV-14 | Created disabled, `play` makes no call; `setEnabled(true)` makes it vibrate; `setEnabled(false)` stops it again | unit | src/app/haptics.test.ts: Haptics/AV_14_Switch | 08-02 |
| AV-14 | Without `navigator.vibrate` `supported` is false and `play` neither calls nor throws; with it `supported` is true; a `vibrate` that throws leaves `play` silent without throwing | unit | src/app/haptics.test.ts: Haptics/AV_14_Unsupported | 08-02 |
| AV-14 | `switchLabels(true)` ends with "Vibration"; `switchLabels(false)` holds "Music", "Sound effects", "Reduced effects" and no "Vibration" | unit | src/app/screens/settings.test.ts: Settings/AV_14_Hidden | 08-04 |
| AV-14 | Stored settings: nothing stored reads `vibration` true; saving `vibration: false` keeps muted and palette and reads back false; an invalid `vibration` value reads true and keeps the object | unit | src/app/storage.test.ts: Storage/AV_14 | 08-04 |

AV-15 is `manual` and gets no row; its timings are seen in the AV_06 cases with
reduced effects off.

The existing rows stay as they are:

- `Settings/AV_10`, `Settings/AV_12`, `Settings/AV_13_Remembered`, the
  `Sound/AV_*` and `HowToPlay/UI_07` tests still hold (default
  `reducedMotion` is "no-preference", so the board keeps its glow).
- DOC-01 to DOC-04 keep their tests in `src/docs.test.ts` (`Docs/DOC_01` to
  `Docs/DOC_04`); 08-05 makes them pass.

## Writers

1. Haptics and settings (unit), in this order:
   1. `src/app/haptics.test.ts`: AV_14_Patterns, AV_14_OneVibration, AV_14_Switch, AV_14_Unsupported (fake `navigator` through `vi.stubGlobal`), about 120 lines.
   2. `src/app/screens/settings.test.ts`: AV_14_Hidden, about 20 lines.
   3. `src/app/storage.test.ts`: adds Storage/AV_14 in the style of Storage/AV_13, about 40 lines.
2. Animations (unit): `src/app/render/animations.test.ts`, Animations/AV_06 with a recording fake 2D context, fake sprites and a layout from `computeLayout`, about 170 lines.
3. Effects (e2e), in this order:
   1. `e2e/pixels.ts`: adds the E16 helpers (side glow sample beside the centre wedge, row difference, box difference against a settled snapshot), about 70 lines.
   2. `e2e/settings.spec.ts`: adds AV_06_Switch, about 40 lines.
   3. `e2e/effects.spec.ts`: AV_06_FollowsDevice, AV_06_Glow, AV_06_Animations, about 200 lines.
