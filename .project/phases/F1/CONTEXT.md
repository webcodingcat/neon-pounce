# F1 Context

Assumptions accepted without a reply (OPTIONS: Accept assumptions: yes), 2026-12-04.

## Assumptions

- The menu music starts with the first tap anywhere on the page, as long as sound is not muted.
- The menu music plays on the start screen and on "Colours" and "How to play" opened from there; pause, "How to play" from pause and game over stay silent; returning to the start screen brings the menu music back.
- The menu music returns when the app comes back from the background on the start screen.
- A new tempo or layer of the game music takes effect from the next bar; beyond level 12 it stays at 150 bpm with all layers.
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
