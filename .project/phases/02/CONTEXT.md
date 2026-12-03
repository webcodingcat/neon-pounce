# Phase 02 context

Assumptions accepted without a reply (option "Accept assumptions: yes").

## Assumptions

- The page opens on a simple start screen with title, slogan "Think fast!", best score and a "Play" button; "How to play" comes in phase 05, the mute button in phase 04.
- The game over screen has "Again" (new game at once) and "Menu" (back to the start screen); "New best!" appears when the score beats the stored best, the first game with points included.
- The temporary end from phase 01 goes away: a piece that fits no ring has to be swiped away (a discard, or a life if the stock is empty) or runs out of time; no warning (RULE-07).
- The HUD shows score, "LV n", three hearts (lost ones dimmed) and five discard slots; "×n" for the combo appears under the score only from combo 2 on; no pause or mute buttons yet.
- The timer arc is drawn flat without glow: full circle at full time, shrinking clockwise, red below 1 s; a mis-tap shows as a visible jump; animations come in phase 04.
- The timer runs from the moment a piece appears, so the 100 ms input grace counts towards it; the first piece of each game, also after "Again", has no arc.
- A swipe counts wherever it starts on the board, also on a ring or the centre disc; a drag released outside the board still counts.
- A single-colour clear at a full stock of 5 returns nothing and the HUD stays at 5.
- A placement that clears a ring and raises the level scores both at the old level's multiplier; the next piece gets the new level's timer and colours.
- Until phase 05 a reload starts a fresh game, and switching apps freezes the timer while the board stays visible.
- Only the best score is stored; a damaged or unknown stored best is treated as no best.
- The simulation keeps thinking time at zero until phase 03; bot games end by losing lives through swipes on blocked pieces; the report keeps its content.
- README "How to play" is rewritten with the full rules of this phase, every number from the tuning file.

## Technical choices

- The core is split into small modules (timer/lives, scoring/levels) behind the unchanged `index.ts` exports; `step` handles tap, swipe and tick; pause and resume stay a no-op until phase 05.
- Event order of one move: placed or discarded or gaveUp or timeout, then ringCleared, discardReturned, lifeLost, levelUp, then spawned, or gameOver instead of spawned; at game over `current` keeps the last piece and `timerMs` is null.
- A mis-tap whose penalty empties the timer emits mistap, timeout, lifeLost and spawned (or gameOver) in the same step; taps and swipes in grace return the state unchanged.
- No `discardReturned` event at a full stock.
- main.ts runs the rAF loop: ticks with `ts - lastTs` capped at 100 ms; the first frame after load or a new game is a baseline only (E7); redraws every frame while playing.
- input.ts takes pointer capture on pointerdown (E8) and emits `swipe` for any gesture of 30 px or more, whatever ring was hit at touch-down.
- New `src/app/screens/` (start, hud, gameover) as DOM over the canvas; each data-testid element's text is the bare number; hearts and discard slots are separate aria-hidden icons.
- `src/app/storage.ts` reads and writes `neon-pounce:best` with format and shape validation; the running game follows in phase 05.
- E2e helper `e2e/harness.ts`: init script fixes `getRandomValues` to fill 42 and installs the clock paused; mirrors the core from the same seed (E6) to plan taps; advances time with `fastForward` steps below the 100 ms cap (E7); taps aim well inside a ring, drags go well beyond 30 px (E8).
- E2e flows: MOVE-11 by tap and swipe in mobile-chromium (touch) and desktop-chromium (mouse, `@desktop`); UI-01 by planned clears and swipes; UI-02 and SCORE-04 by playing points, six swipes to game over, then a reload.
- `classifyGesture` gets its MOVE-12 unit test now; `ringAt` is unchanged; existing GEN_04 and SIM_01 tests stay valid unchanged.

## Questions

- none
