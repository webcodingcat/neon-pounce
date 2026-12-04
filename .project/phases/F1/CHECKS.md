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

## AV-07 From the first tap a calm menu loop plays on the start screen and its views, and stops when a game starts.

- Start: as AV-11; phone sound on, speaker button not crossed out.
- Setup: reload the page so the sound has not started yet.
- Steps: 1. Tap anywhere on the start screen. 2. Open "Colours" and "How to play" and go back. 3. Tap "Play". 4. Pause, tap "Menu".
- Expected: a calm loop (slower, no drums) starts with the first tap and keeps playing in "Colours" and "How to play"; it stops when the game music starts; after "Menu" the calm loop returns on the start screen.
- Result: does not fit, see plan (2026-12-04: the menu loop plays, but on the iPhone it kept playing, much slower, with the browser in the background)

## AV-09 The game music builds tension: the user finds it driving in high levels and when the timer runs short.

- Start: as AV-11.
- Setup: none.
- Steps: 1. Play a long game and listen as the level rises (new layers from levels 4, 7 and 10, faster tempo). 2. Let the timer run low on a piece and listen for the driving tick.
- Expected: the music gets noticeably faster and fuller with the level, and the tick when time runs short adds pressure; pause and game over are silent.
- Result: does not fit, see plan (2026-12-04: the beat rises but the calm harmony works against it and it soon sounds hectic; the user chose a chiptune-arcade direction)

## UI-08 The user finds the "How to play" pages clear, the pictures of joker and cleaner included.

- Start: as AV-11.
- Setup: none.
- Steps: 1. On the start screen tap "How to play". 2. Read every page with "Next" (or swipe), go back with "Back". 3. Open it again from the pause screen.
- Expected: eight short pages, each with a picture in the game look; joker and cleaner each have a page that makes clear what they do; it always opens on page 1.
- Result: fits (2026-12-04; the cleaner page's "no points" changes with the cleaner scoring finding)
