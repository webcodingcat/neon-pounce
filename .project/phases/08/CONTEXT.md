# Phase 08 context

The assumptions were accepted without a reply (`Accept assumptions: yes`).

## Assumptions

- Until the player touches "Reduced effects", the switch shows what the device asks for (on when the phone is set to reduce motion); the first tap stores a fixed choice, with no way back to "follow the device" short of clearing the site data.
- Turning "Reduced effects" on or off applies at once: the glow disappears or returns right away, and running effects stop.
- With reduced effects the timer arc stays but loses its glow, so no glow is left anywhere on the board.
- With reduced effects the red flash of a mis-tap stays without the ring shaking, and the red centre flash of a lost piece stays.
- The palette previews in "Settings" and the "How to play" pictures also draw without glow while reduced effects is on.
- Every cleared ring flashes white and bursts outwards over 400 ms; a single-colour ring also glows in its own colour during the flash.
- The rising "+<points>" text is white with a white glow; a single-colour ring reads "+<points> ×3"; a ring emptied by the cleaner shows its points the same way, an empty ring cleaned shows nothing.
- A lost life shakes only the board drawing (strongest at the start, settled within 250 ms); the HUD does not move; the last life shakes too, under the game-over view.
- When one move gives two vibrating events, one vibration plays: lost life before single-colour ring before cleared ring before mis-tap.
- No vibration plays in the background or before the first tap; nothing is shown when the phone ignores it.
- The README "Settings" screenshot is retaken with the new switches; README "Settings" describes "Reduced effects" and "Vibration".

## Technical choices

- `main.ts` resolves `settings.reducedEffects ?? matchMedia("(prefers-reduced-motion: reduce)").matches` once at boot (no `change` listener, E12); a switch change saves an explicit boolean.
- `buildSprites(layout, dpr, palette, glow = true)` gets an appended flag; the sprite cache keys on it; `setReducedEffects(on)` also drops the timer glow; `drawHowToPicture` and `showHowToPlay` get an appended `reduced` parameter; the Settings preview reads it from the settings passed in.
- `createAnimations` gets `setReduced(on)`: reduced, only the mis-tap red flash without jiggle and the centre flash are kept; `setReduced(true)` clears the list.
- The shake is `offset(now): { dx, dy }` of the animation list, applied by `drawBoard` as a canvas translate after the background fill (E16), amplitude `(1 − p) × 6`, largest at p = 0.
- The pop-up is drawn per frame with layered translucent strokes plus `fillText` (E16); `CLEAR_MS` becomes 400.
- `haptics.ts`: a pattern table; `play(events)` picks one pattern per step by the priority above and calls `navigator.vibrate` once inside try/catch, ignoring the result; `supported = typeof navigator.vibrate === "function"`; `main.ts` calls it next to `sound.play`.
- `showSettings(root, settings, actions, canVibrate)`: `SettingsActions` gains `onReducedEffects` and `onVibration`; "Vibration" is left out when `canVibrate` is false.
- E2e proof of AV-06 follows E16; "follows the device" through `test.use({ reducedMotion: "reduce" })`.

## Questions

- none
