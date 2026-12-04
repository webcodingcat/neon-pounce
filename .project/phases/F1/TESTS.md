# Tests: phase F1 Feedback fixes

AV-07, AV-09, AV-11 and UI-08 are manual; they go to CHECKS.md at the close,
with AV-01 for the wider ring gaps (a look, no row). DOC-01 to DOC-03 keep
their tests in `src/docs.test.ts`. MOVE-10 keeps its tests: they read the
layout, so the new ring geometry needs no change there.

E2e observation as before (DECISIONS "How e2e tests observe the game"): the
board through `neon-pounce:save` and the mirror of `e2e/harness.ts`, the
settings through `neon-pounce:settings`. Canvas colours and pictures by
pixel samples as E11 says. Helpers, written first by the writer:

- `e2e/pixels.ts`: `centreSegmentRgb(page, layout, position)` reads one 1×1
  pixel of `#board-canvas` at 0.55 × 0.9 × `centreRadius` along
  `slotAngle(position)`, at CSS coordinates × min(devicePixelRatio, 2);
  `expectedRgb(hex)` gives min(255, hex + `#0b0618`) per channel, compared
  with ±8 per channel; `litShare(canvasLocator)` returns the share of pixels
  with alpha > 200 and a channel more than 40 away from `#0b0618`.
- `e2e/harness.ts`: `Game.boardLayout()` returns the measured layout.
- Read colours only after a frame and at least 300 ms of fake time after an
  input (E11); a palette check uses a segment whose colour index is not 1
  (Candy and Signal share it).

| Requirement | Behaviour | Level | Test | Plan |
|-------------|-----------|-------|------|------|
| UI-06 | "Menu" on the pause screen shows the start screen without a game-over view, removes the save and leaves the best score unchanged (a game with points, best "—" before and after); "Play" then starts a new game | e2e | e2e/pause.spec.ts: Pause › UI_06 @webkit | F1-06 |
| UI-07 | the pages hold the eight topics in order (position, place, mistap, discard, clear, joker, cleaner, levels), page 1 opens with the position sentence, every page has one to three lines | unit | src/app/screens/howtoplay.test.ts: HowToPlay › UI_07 | F1-05 |
| UI-07 | from the start screen "How to play" opens on page 1; "Next" walks through the eight pages in topic order, each with a drawn picture (lit share above 1 %) and page 8 showing "Done"; "Back" returns one page; "Back" on page 1 and "Done" on the last page close the view to the start screen | e2e | e2e/howtoplay.spec.ts: HowToPlay › UI_07 @webkit | F1-05 |
| AV-08 | table: tempo 110 at level 1, 150 at level 12 and beyond, rising with every level; layers none at levels 1 to 3, hi-hat from 4, second arpeggio from 7, pulsing bass from 10, and a layer once added stays at every higher level | unit | src/app/audio/music.test.ts: Music › AV_08 | F1-03 |
| AV-10 | table of stored settings: none, `{format 1, muted}` without palette, unknown palette → Arcade with `muted` kept and the key not removed; `savePalette` keeps a stored `muted: true` and writes `muted: false` when none is stored; `saveMuted` keeps a stored palette; a saved palette reads back | unit | src/app/storage.test.ts: Storage › AV_10 | F1-02 |
| AV-10 | the "Colours" view offers Arcade, Candy and Signal with Arcade pressed by default and the centre segment of a game in Arcade colours; choosing Candy presses it, stores `palette: "candy"` beside `muted`, and the next game's centre segment shows the Candy colour; after a reload Candy is still pressed and the board still Candy | e2e | e2e/colours.spec.ts: Colours › AV_10 @webkit | F1-06 |

## Adjusted tests

Plan F1-05 replaces `howToPlayText` with `howToPlayPages`; these tests change
what they read, not what they check:

| Requirement | Before | After |
|-------------|--------|-------|
| UI-03 | e2e/howtoplay.spec.ts UI_03: the view opens with the sentence, then the eight lines in order, from start and pause | same test: the view opens on page 1 with the sentence, from start and pause; "Back" closes it |
| DOC-04 | src/docs.test.ts DOC_04: the numbers of sentence and lines come from the tuning file and follow a changed tuning | same test over the lines of all pages of `howToPlayPages` |

## Writers

One writer (seven rows), in this order:

1. Unit: src/app/audio/music.test.ts, src/app/storage.test.ts (AV_10 added),
   src/app/screens/howtoplay.test.ts, ~170 lines.
2. E2e: e2e/pixels.ts and `Game.boardLayout()` in e2e/harness.ts first, then
   e2e/pause.spec.ts, e2e/howtoplay.spec.ts (UI_07 added, UI_03 left to
   F1-05), e2e/colours.spec.ts, ~280 lines.
