# Tests: phase 05 Pause, saving, how to play and offline

UI-04 is manual (the test person of SPEC.md "Manual test with a test
person"); its guide goes to CHECKS.md. DOC-01 to DOC-03 keep their tests in
`src/docs.test.ts`; DOC-04 gets its row here.

E2e observation (E10, DECISIONS "How e2e tests observe the game"): the board
through `neon-pounce:save`, the HUD through its `data-testid` values, the
mirror of `e2e/harness.ts` fed with the same inputs, `pause` and `resume`
included. Harness additions, owned by the e2e writer and written first:

- `Game.hide()` / `Game.show()`: override `document.visibilityState` and
  `document.hidden` and dispatch `visibilitychange` (the only way to
  background a page in Playwright, E10).
- `Game.pause()` / `Game.resume()`: click "Pause" / "Resume" and feed the
  mirror `pause` / `resume`.
- `Game.readSave()`: the parsed `neon-pounce:save` value or null.
- `Game.open(page, testInfo, { discardable: true })`: adds the lifecycle
  blockers to the init script (capture listeners stopping `pagehide`,
  `visibilitychange`, `beforeunload` and `unload` once
  `window.__discarding` is true); `Game.discardAndReopen()` hides the page,
  sets the flag, closes it and opens a new page in the same context with
  the init scripts and the paused clock again, expecting the pause view.
- `Game.reload()` accepts the pause view instead of the start screen.
- `Game.waitForServiceWorker()`: `expect.poll` on
  `navigator.serviceWorker.controller` with a 10 s deadline.

"Board hidden" means `#board-canvas` is hidden for Playwright (`#board` has
`visibility: hidden`); "timer stopped" means the saved `timerMs` stays the
same while the fake clock runs on for 2 s in frames of `FRAME_MS`.

| Requirement | Behaviour | Level | Test | Plan |
|-------------|-----------|-------|------|------|
| SAVE-01 | pause turns a playing game paused with a `paused` event; while paused ticks leave the timer, taps and swipes leave the state unchanged with no events; resume returns to playing with a `resumed` event and the same timer, spawn age and mis-tap count; pause and resume in any other status (over, paused for pause, playing for resume) change nothing | unit | src/core/game.test.ts: Core/SAVE_01 | 05-01 |
| SAVE-01 | after a few moves tapping "Pause" shows "Paused", hides the board and stops the timer (saved state equals the mirror after `pause`); "Resume" shows the board, the next frames run the timer down as in the mirror and a tap on a fitting ring places the piece (tagged `@webkit`) | e2e | e2e/save.spec.ts: Save/SAVE_01 | 05-06 |
| SAVE-02 | sending a running game to the background shows the pause view, hides the board and saves it paused; coming back keeps it paused with the timer stopped until "Resume" (tagged `@webkit`) | e2e | e2e/save.spec.ts: Save/SAVE_02 | 05-06 |
| SAVE-03 | after some moves a reload shows the pause view with the board hidden, the save equals the mirror after `pause` exactly and the HUD shows its values; "Resume" and a tap continue exactly as the mirror (tagged `@webkit`) | e2e | e2e/save.spec.ts: Save/SAVE_03_Reload | 05-06 |
| SAVE-03 | after some moves a discarded tab (stand-in of E10) reopens in the pause view with the save equal to the mirror after `pause`; "Resume" and a tap continue exactly as the mirror (tagged `@webkit`) | e2e | e2e/save.spec.ts: Save/SAVE_03_Discard | 05-06 |
| SAVE-03 | a game state saved with `saveGame` (one mid-game with a joker in a ring and a timer, one paused first piece with `timerMs` null) comes back from `loadSave` deep-equal | unit | src/app/storage.test.ts: Storage/SAVE_03 | 05-02 |
| SAVE-04 | a save whose `format` is not 1 (0, 2, missing) gives null and the key is removed | unit | src/app/storage.test.ts: Storage/SAVE_04_UnknownVersion | 05-02 |
| SAVE-04 | a damaged save gives null without throwing and the key is removed; table: not JSON, JSON `null`, a missing field, 5 rings, a ring of 7 slots, a slot of unknown kind, a colour 6, a piece position 6, an rng with 3 numbers or a negative one, a bag entry 7, status "over", `timerMs` a string | unit | src/app/storage.test.ts: Storage/SAVE_04_Damaged | 05-02 |
| SAVE-04 | with storage that throws on every call, `loadSave` gives null and `saveGame` and `clearSave` do not throw | unit | src/app/storage.test.ts: Storage/SAVE_04_StorageUnavailable | 05-02 |
| UI-03 | "How to play" on the start screen opens a view whose first text is the position sentence of SPEC.md, followed by its lines; "Back" returns to the start screen; from the pause view the same, "Back" returns to the pause view with the board still hidden (tagged `@webkit`) | e2e | e2e/howtoplay.spec.ts: HowToPlay/UI_03 | 05-06 |
| DOC-04 | `howToPlayText(TUNING)` states only numbers of the tuning file (same rule as DOC_02: ms also in s, chances also in %); with a changed tuning (lives, start and maximum discards, mis-tap penalties, first and last level timer, combo maximum, bonus start placement) the text shows each new value and no longer the old one | unit | src/docs.test.ts: Docs/DOC_04 | 05-03 |
| PWA-01 | after the first visit and once the service worker controls the page, an offline reload shows the start screen, "Play" starts a game and a tap on a fitting ring places the piece as in the mirror (tagged `@webkit`) | e2e | e2e/offline.spec.ts: Offline/PWA_01 | 05-04 |

Writers, in this order:

1. Unit: `src/core/game.test.ts` (SAVE_01 in group Core), `src/app/storage.test.ts`
   (stubbed in-memory `localStorage` via `vi.stubGlobal`, a valid state from
   `newGame` and `step`), `src/docs.test.ts` (DOC_04, reusing its
   `tuningNumbers`); about 230 lines.
2. E2e: `e2e/harness.ts` additions first, then `e2e/offline.spec.ts`,
   `e2e/save.spec.ts`, `e2e/howtoplay.spec.ts`; about 350 lines.
