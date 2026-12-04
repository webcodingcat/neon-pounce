# F1 Context

Assumptions accepted without a reply (OPTIONS: Accept assumptions: yes), 2026-12-04.

## Assumptions

- The menu music starts with the first tap anywhere on the page, as long as sound is not muted.
- (Superseded by the findings below) The menu music plays on the start screen and on "Colours" and "How to play" opened from there; pause, "How to play" from pause and game over stay silent; returning to the start screen brings the menu music back.
- The menu music returns when the app comes back from the background on the start screen.
- A new tempo or layer of the game music takes effect from the next bar; beyond level 12 it stays at the top tempo with all layers (150 bpm superseded by 140 below).
- The driving tick starts and stops within a sixteenth of the timer crossing one third of its full time; no tick on the first piece (no timer) or while paused.
- "Menu" on the pause screen asks no confirmation.
- "How to play" always opens on page 1.
- The "How to play" pictures are still images in the chosen palette; the flight into the slot is a faint trail from centre to slot.
- Each palette preview in "Colours" shows six rings, each filled with one of the six colours.
- Choosing a palette keeps the "Colours" view open; "Back" returns to the start screen.
- A saved running game uses the palette chosen last; the palette changes only from the start screen.
- README "How to play" and "Architecture" are updated for palettes, "Menu", the new pages and the music.

## Technical choices

- `render/palettes.ts` exports `PALETTES`, `PaletteId`, `DEFAULT_PALETTE`, `isPaletteId`; `PALETTE` in sprites.ts goes; `buildSprites(layout, dpr, palette)`; the board sprite cache keys on size, pixel ratio and palette (E11); `drawBoard` keeps its signature, board.ts gets `setPalette(id)`.
- How-to-play pictures and palette previews draw synchronously on their own small canvases with their own layout and `buildSprites` (E11).
- `howToPlayPages(tuning?)` replaces `howToPlayText`; the UI-03 e2e test and DOC-04 read the pages and check the same things.
- Storage: `loadPalette()` returns Arcade for a missing or unknown value without removing the key; `savePalette(id)` writes `muted` (false if none) with it; `saveMuted` keeps a stored `palette` and adds no field otherwise.
- `showStart` gets `onColours` as a new last parameter; `showPause` gets `onMenu`; `showHowToPlay(root, onBack, palette)`.
- Music: `createMusic` gains a mode (menu or game), `setUrgent(boolean)` and the pure `layersFor(level)`; `tempoFor` runs 110 to 150; `Sound` gains `startMenuMusic()` and `setUrgent()`, called by main.ts from the frame loop.
- Audio unlock moves to one document-level `pointerup` listener; the existing click listener goes.
- Ring geometry is the two constants in layout.ts (0.35, 0.14); MOVE-10 tests and the e2e harness read the layout.
- AV-10 e2e samples the centre wedge as E11 says; UI-07 counts a picture as drawn above 1 % lit pixels.

## Findings from manual testing (F1-08 to F1-11)

Assumptions accepted without a reply (OPTIONS: Accept assumptions: yes), 2026-12-04.

- The cleaner scores only the ring's clear points, no placement points; an empty ring scores nothing.
- The cleaner's points use the level multiplier from before any level-up it causes.
- A ring clears as soon as it is full, so a cleaner never meets a full ring and never earns the single-colour bonus or a discard.
- The cleaner's clear sound rises with the combo like a normal clear.
- "How to play" page 7 says the cleaner scores the ring like a cleared ring and raises the combo.
- Only score and combo change, not placements or the discard stock, so the sign-off of the simulation report (SIM-08) stays valid.
- The music runs over Am-G-F-E, E as a major chord.
- Game music 120 bpm at level 1, evenly to 140 bpm at level 12 and beyond; menu loop 90 bpm.
- From level 10 the main arpeggio and the bass play sixteenths.
- Kick a short falling chip thump; snare and hi-hat noise; the urgent tick a short high blip.
- Pause, "How to play" from pause and game over play the menu loop; "Resume", "New game" and "Again" bring the game loop back from bar 1.
- "Menu" on the pause screen keeps the running menu loop going.
- Switching between loops cuts at once, the new loop from bar 1.
- In the background the music stops at once, scheduled notes included; on return the current screen's loop starts from bar 1, on the iPhone possibly only at the next tap.

Technical choices:

- `clean()` in `src/core/game.ts` reuses `nextCombo` and `clearPoints`; single-colour is "ring full and `isSingleColour`"; event and type shapes unchanged.
- Music layer names stay `"hihat" | "arp2" | "pulseBass"`; `pulseBass` stands for arpeggio and bass in sixteenths.
- `Sound` reads `document.visibilityState` on every sync (E10), guarded for a missing `document`.
- `setVisible(false)` stops the sequencer and calls `ctx.suspend()`; `setVisible(true)` resumes and the loop restarts once the context runs.
- `visibilitychange` and `pagehide` call `sound.setVisible(false)` before `pauseGame`.
- `toPause` and `finishGame` call `startMenuMusic`; the `stopMusic` calls in `pauseGame`, `finishGame` and `abandonGame` go.

## Second findings from manual testing (F1-12 to F1-14)

Assumptions accepted without a reply (OPTIONS: Accept assumptions: yes), 2026-12-04.

- From level 4 the triangle bass jumps between root and octave on every sixteenth; below it plays eighths as before.
- From level 10 only the main arpeggio plays sixteenths; the bass stays with the level-4 octave jumps.
- Kick, snare, second arpeggio, urgent tick, menu loop and tempo stay; the off-sixteenth noise (the old hi-hat) goes.
- README "Sound" gains one sentence: on the iPhone the silent switch mutes the game like other web pages, and the sound stops when Safari goes to the background; no layer names or bpm figures.

Technical choices:

- `src/app/audio/index.ts`: `setPlaybackSession` and its call in the first `unlock()` go; the visibility handling of F1-10 stays.
- `src/app/audio/music.ts`: `MusicLayer = "bassOctaves" | "arp2" | "fastArp"`; the `layersFor` signature stays.
