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
| AV-08 | table: tempo 120 at level 1, 140 at level 12 and beyond, rising with every level; layers none at levels 1 to 3, `bassOctaves` from 4, `arp2` from 7, `fastArp` from 10, and a layer once added stays at every higher level | unit | src/app/audio/music.test.ts: Music › AV_08 | F1-03, F1-09, F1-13 |
| SCORE-03 | table, cleaner tapped with combo 2 unless stated: a mixed ring of five segments → ringCleared `{byCleaner: true, singleColour: false, combo: 3, points: 100 × multiplier × 3}`, score up by exactly those points (no placement points), combo 3, longest combo raised, no discard back, single-colour count unchanged; a ring of five segments of one colour → the same, not single-colour; combo at the maximum 6 stays 6 and scores × 6; the cleaner placement that causes a level-up scores with the multiplier of the level before; an empty ring → no ringCleared, score and combo (2) unchanged | unit | src/core/game.test.ts: Core › SCORE_03 | F1-08 |
| AV-10 | table of stored settings: none, `{format 1, muted}` without palette, unknown palette → Arcade with `muted` kept and the key not removed; `savePalette` keeps a stored `muted: true` and writes `muted: false` when none is stored; `saveMuted` keeps a stored palette; a saved palette reads back | unit | src/app/storage.test.ts: Storage › AV_10 | F1-02 |
| AV-10 | the "Colours" view offers Arcade, Candy and Signal with Arcade pressed by default and the centre segment of a game in Arcade colours; choosing Candy presses it, stores `palette: "candy"` beside `muted`, and the next game's centre segment shows the Candy colour; after a reload Candy is still pressed and the board still Candy | e2e | e2e/colours.spec.ts: Colours › AV_10 @webkit | F1-06 |

## Adjusted tests

Plan F1-05 replaces `howToPlayText` with `howToPlayPages`; these tests change
what they read, not what they check:

| Requirement | Before | After |
|-------------|--------|-------|
| UI-03 | e2e/howtoplay.spec.ts UI_03: the view opens with the sentence, then the eight lines in order, from start and pause | same test: the view opens on page 1 with the sentence, from start and pause; "Back" closes it |
| DOC-04 | src/docs.test.ts DOC_04: the numbers of sentence and lines come from the tuning file and follow a changed tuning | same test over the lines of all pages of `howToPlayPages` |

Findings from manual testing (F1-08 to F1-11): SCORE-03 and AV-08 changed,
so their existing tests contradict the requirements and are rewritten from
the rows above; both fail on the code before F1-08 and F1-09:

| Requirement | Before | After |
|-------------|--------|-------|
| SCORE-03 | src/core/game.test.ts SCORE_03: a cleaner on a mixed or single-colour ring scores 0 and leaves score, combo, discards and single-colour count unchanged | same test name: the table of the SCORE-03 row |
| AV-08 | src/app/audio/music.test.ts AV_08: tempo 110 to 150 | same test: tempo 120 to 140, layers as before |

AV-07 (menu loop on pause and game over, silence in the background) is
manual and gets no row; the iPhone background bug cannot be reproduced here
(E10 only overrides visibility, and the current code already stops the loop
on that override in Chromium), so the user re-checks AV-07 and AV-09 on the
phone at the close. The cleaner text of "How to play" page 7 has no own row:
UI-07 and DOC-04 keep their tests, UI-08 was confirmed. The simulation
checks (sim/checks.test.ts) run unchanged with the new scoring.

Findings of the second check (F1-12 to F1-14): the AV-08 layer names
changed, so AV_08 is rewritten from the AV-08 row above and fails on the code
before F1-13:

| Requirement | Before | After |
|-------------|--------|-------|
| AV-08 | src/app/audio/music.test.ts AV_08: layers `hihat`, `arp2`, `pulseBass` from 4, 7, 10 | same test: layers `bassOctaves`, `arp2`, `fastArp` from 4, 7, 10; tempo as before |

Dropping the playback audio session (F1-12) has no row: AV-07 is manual,
`navigator.audioSession` exists in neither test browser (E9), and the
background behaviour on an iPhone cannot be reproduced here; the user
re-checks AV-07 and AV-09 on the phone at the close. The README sentence
on the silent switch (F1-14) is covered by DOC-01 to DOC-03 as they stand.

## Writers

Findings of the second check: one writer, unit only, ~10 lines:
src/app/audio/music.test.ts (AV_08 layer names in `expectedLayers` and the
comment).

Findings from manual testing: one writer, unit only, ~70 lines:
src/core/game.test.ts (SCORE_03 rewritten), src/app/audio/music.test.ts
(AV_08 tempo values).

Earlier F1 plans: one writer (seven rows), in this order:

1. Unit: src/app/audio/music.test.ts, src/app/storage.test.ts (AV_10 added),
   src/app/screens/howtoplay.test.ts, ~170 lines.
2. E2e: e2e/pixels.ts and `Game.boardLayout()` in e2e/harness.ts first, then
   e2e/pause.spec.ts, e2e/howtoplay.spec.ts (UI_07 added, UI_03 left to
   F1-05), e2e/colours.spec.ts, ~280 lines.

Finding of the third check (F1-15, fresh audio context after the background) has no row: AV-07 is manual, Chromium resumes the old context after the visibility override (E10), so the iPhone bug cannot be reproduced here; e2e/sound.spec.ts (mute across the session) stays green, and the user re-checks AV-07 and AV-09 on the phone at the close.

Finding of the fourth check (F1-16, swipe tolerance): MOVE-12 changed, so
MOVE_12 is rewritten and fails on the code before F1-16:

| Requirement | Before | After |
|-------------|--------|-------|
| MOVE-12 | src/app/gesture.test.ts MOVE_12: below 30 px tap, from 30 px swipe, eight directions | same test: `classifyGesture({ down, up, durationMs, sameRing })` over eight directions; tap below `swipeMinPx`; tap at and above it when `sameRing` is true; tap at and above it when the average speed is just below `swipeMinSpeed`; swipe at `swipeMinPx` and at 200 px with speed at or above `swipeMinSpeed` and `sameRing` false |

MOVE_11 (e2e/game.spec.ts) stays as it is: its swipe starts at the centre
and is long and quick.

Findings of the fourth check: one writer, unit only, ~30 lines:
src/app/gesture.test.ts (MOVE_12).

