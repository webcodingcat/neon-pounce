# Phase 05 context

Assumptions accepted without a reply (Accept assumptions: yes). Last phase of milestone 1.

## Assumptions

- After "Resume" the piece continues with exactly the time it had left; no extra grace and no countdown.
- Music stops while paused and starts again on "Resume".
- The pause screen has no mute button; mute stays on the start screen and in the HUD.
- "New game" on the pause screen starts a fresh game at once without asking; the abandoned game is lost and does not count as a best score (recorded only at game over).
- "Back" in "How to play" returns to the screen it was opened from (start or pause).
- "How to play" starts with the position sentence in large type, followed by eight short lines whose numbers all come from the tuning file: tap to place; swipe to discard (3 at the start, at most 5); a tap on a full slot costs 0.5, 1, 2, then 4 s; the timer runs from 5.5 s down to 2 s and there are 3 lives; a single-colour ring scores ×3 and gives a discard back; the combo goes up to ×6; joker and cleaner appear from placement 20; a position blocked in every ring has no special rule.
- If the browser cannot save (storage full or blocked), the game plays normally without saving and without a message.
- A new version never reloads an open game; it loads at the next start after all windows were closed, without a notice.
- The home-screen icon is a glowing cyan ring with one magenta wedge on the dark violet background, also used as the tab icon; the home-screen name is "Neon Pounce".

## Technical choices

- Core: "pause" moves playing to paused and emits "paused", "resume" moves back and emits "resumed"; ticks, taps and swipes are ignored while paused; timer, time since spawn and mis-tap count stay unchanged; pause/resume in any other status return the state unchanged.
- `storage.ts` gets `SAVE_KEY`, `loadSave(): GameState | null`, `saveGame(state)`, `clearSave()`; `loadSave` validates the full shape (format 1, every field and type, 6 × 6 rings with valid slots, valid current piece, 4 uint32 RNG numbers, bag entries in range, status "playing" or "paused") and removes a value that fails; main.ts passes a restored "playing" save through `step(pause)`.
- The "How to play" text comes from a pure `howToPlayText(tuning): { sentence: string; lines: string[] }` in `src/app/screens/howtoplay.ts`; the DOC-04 unit test calls it with a changed tuning.
- New screens `src/app/screens/pause.ts` and `src/app/screens/howtoplay.ts`; the HUD gets the pause icon button; main.ts saves and pauses on `visibilitychange` (reading `document.visibilityState` at each event) and on `pagehide`, removes the save at game over, and shows the pause view at boot when a save exists.
- vite.config.ts adds VitePWA: `registerType: "prompt"` without a refresh handler; `injectRegister: NO_SW ? false : "auto"` and `selfDestroying: !!NO_SW`; manifest with name and short_name, `start_url`, `scope` and `id` set to the base path, standalone, portrait, theme and background `#0b0618`, `lang` "en"; icons `pwa-192x192.png`, `pwa-512x512.png`, `maskable-icon-512x512.png` (purpose "maskable"); `includeAssets` for the favicon and `apple-touch-icon-180x180.png`; index.html gets their `<link>` tags.
- Icons: an SVG source plus PNGs rendered once from it with a one-off screenshot through the project's own Playwright, committed under `public/`; no icon generator is downloaded or added as a dependency (changed by the main session: avoids running a package that is not a project dependency).
- E2e harness after E10: shared `hide()`/`show()` helpers overriding `document.visibilityState`; a discarded-tab stand-in with lifecycle blockers in the init script, a `__discarding` flag, `close` and a new page with the clock installed again; a wait for `navigator.serviceWorker.controller` with `expect.poll`; a way to open the app expecting the pause screen instead of "Play".
- Test levels: SAVE-04 is a Vitest unit test of storage.ts with a stubbed in-memory `localStorage`; SAVE-01 to SAVE-03, UI-03 and PWA-01 are e2e tests, tagged `@webkit` where E10 showed both engines work.

## Questions

- none
