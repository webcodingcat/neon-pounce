# Tests: phase 04 Neon look and sound

AV-01 to AV-04 are manual and have no row; their guide goes to CHECKS.md.
DOC-01 to DOC-03 keep their tests in `src/docs.test.ts`; DOC-04 waits for
the in-game "How to play" of phase 05.

AV-05 is observed with a test-side probe (`e2e/audio-probe.ts`), added with
`page.addInitScript` before `Game.open` like the crypto override (E9): it
wraps `AudioNode.prototype.connect`, records the node connected to an
`AudioDestinationNode` as the master, and `read()` returns its
`gain.value` and `context.state`, or null when Web Audio is missing. The
product gets no hook. The fake clock stops the music scheduler's timer, so
the tests read only the master gain, never notes.

Sound in the tests: Playwright's WebKit on Windows has no Web Audio (E9),
so gain checks run in mobile-chromium only. There they must not pass
vacuously: in mobile-chromium the test fails when no master is found after
the first tap on the board (expect.poll with a 3 s deadline). It does not
require the context to reach "running", since a host without an audio
device (CI on ubuntu) may keep it suspended while `gain.value` stays
readable. In mobile-webkit the AV_05_Remembered test checks the switch and
the saved key only.

| Requirement | Behaviour | Level | Test | Plan |
|-------------|-----------|-------|------|------|
| AV-05 | during a game (after a tap on the board) the master gain is above 0; tapping the HUD mute button sets it to 0 in the same moment (read once right after the click, no polling) and marks the button pressed; tapping again brings the gain above 0 | e2e | e2e/sound.spec.ts: Sound/AV_05_Silence | 04-05 |
| AV-05 | muting on the start screen stores `{ "format": 1, "muted": true }` under `neon-pounce:settings`; after a reload the start screen's mute button is pressed, and in mobile-chromium the master gain of the next game is 0 from its first tap; unmuting stores `muted: false` (tagged `@webkit`) | e2e | e2e/sound.spec.ts: Sound/AV_05_Remembered | 04-05 |

Writers: one writer, `e2e/audio-probe.ts` and `e2e/sound.spec.ts` (about
150 lines), using `Game` of `e2e/harness.ts` unchanged.
