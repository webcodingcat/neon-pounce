# CHECKS: phase F1 Feedback fixes

All five checks run in one session on the phone; start once and go through them in order.

## AV-11 In each of the three palettes the user tells all six colours apart at a glance on the phone.

- Start: `npm run dev:phone` on the computer, then open the printed "Network" address (`http://<your-ip>:5173/neon-pounce/`) in the phone's browser.
- Setup: phone and computer in the same network. Claude can start the server for you.
- Steps: 1. On the start screen tap "Colours". 2. Look at the three previews (Arcade, Candy, Signal); each shows six rings, one per colour. 3. Choose a palette, tap "Back", play until about level 10 (six colours in play), then repeat with the other two palettes.
- Expected: in every palette all six colours are told apart at once, yellow and green in particular; the chosen palette has a white outline and stays chosen after a reload.
- Result: fits (2026-12-04)

## AV-01 Board, segments, timer arc, flight into the slot and ring clearing have the neon-glow look of UI-SPEC.md (re-check: wider gaps between the rings).

- Start: as AV-11.
- Setup: none.
- Steps: 1. Tap "Play". 2. Look at the six rings around the centre. 3. Tap rings near the gap between two rings and check the intended ring gets the piece.
- Expected: neighbouring rings have a clear gap between them and the board no longer looks cramped; taps still hit the intended ring.
- Result: fits (2026-12-04)

## AV-07 From the first tap a calm menu loop plays on the start, pause and game-over screens and their views, gives way to the game music while a game runs, and falls silent while the page is in the background.

- Start: as AV-11; phone sound on, speaker button not crossed out; on the iPhone use Safari.
- Setup: reload the page so the sound has not started yet.
- Steps: 1. Tap anywhere on the start screen. 2. Open "Colours" and "How to play" and go back. 3. Tap "Play", then pause; open "How to play" from the pause screen and go back; tap "Resume". 4. Play to game over, then tap "Again". 5. On the start screen with the menu loop playing, send Safari to the background (home gesture) for about ten seconds, then return; do the same during a game. 6. Flip the ring/silent switch to silent while music plays, then back.
- Expected: the calm chiptune loop starts with the first tap and plays on the start, colours, how-to-play, pause and game-over screens; the game music plays during the game and starts again after "Resume" and "Again"; in the background there is no sound at all, not even slowed down, without closing the browser, and on return the loop of the current screen starts again (on the iPhone possibly only at the next tap); the silent switch mutes the game like any web page.
- Result: 2026-12-04, fourth check on the iPhone: silent in the background, music back after returning

## AV-09 The game music builds tension: the user finds it driving in high levels and when the timer runs short.

- Start: as AV-11.
- Setup: none.
- Steps: 1. Play a long game and listen as the level rises (from level 4 the bass jumps between low and high note in quick steps, a second higher arpeggio from level 7, the main arpeggio twice as fast from level 10, tempo rising slightly; no ticking hi-hat any more). 2. Let the timer run low on a piece and listen for the high ticking.
- Expected: chiptune-arcade music whose harmony and beat pull the same way; it gets fuller and more driving with the level without sounding hectic, and the tick when time runs short adds pressure.
- Result: 2026-12-04, third check: bass octave jumps from level 4 build tension without the ticking

## UI-08 The user finds the "How to play" pages clear, the pictures of joker and cleaner included.

- Start: as AV-11.
- Setup: none.
- Steps: 1. On the start screen tap "How to play". 2. Read every page with "Next" (or swipe), go back with "Back". 3. Open it again from the pause screen.
- Expected: eight short pages, each with a picture in the game look; joker and cleaner each have a page that makes clear what they do; it always opens on page 1.
- Result: fits (2026-12-04; the cleaner page's "no points" changes with the cleaner scoring finding)
