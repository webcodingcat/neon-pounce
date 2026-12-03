# CHECKS: phase 01 Walking skeleton

## PLAY-01 On the user's phone the board fits the screen and taps hit the intended ring reliably.

- Start: `npm run dev:phone` on the computer, then open the printed "Network" address (`http://<your-ip>:5173/neon-pounce/`) in the phone's browser.
- Setup: phone and computer in the same network; nothing else. Claude can start the server for you.
- Steps: 1. Hold the phone upright and look at the board. 2. Tap each of the six rings once with the segment shown in the centre, also near the edges between two rings, and tap a few times well beside the rings. 3. Keep placing segments until one ring has all six slots filled. 4. Play on until no segment fits any more, then tap a ring once.
- Expected: the board with six rings around the centre disc fills the screen width without being cut off; every tap on a ring (or just next to its edge) puts the segment into that ring, at the slot that matches its position, and a tap well beside the rings does nothing; a full ring empties at once; after "no fit" one tap on a ring starts a new, empty board.
- Result: open (asked again after the MOVE-10 change, plans 01-07 and 01-08)

## UI-05 The game fills a phone screen in portrait without scrolling or zooming (the part the automatic test cannot see).

- Start: as for PLAY-01.
- Setup: as for PLAY-01; if you can, also try an iPhone (Safari) and an Android phone (Chrome).
- Steps: 1. Try to scroll the page up and down. 2. Spread two fingers on the board, then on the empty strip above it. 3. Double-tap quickly on the board. 4. Scroll the browser so its address bar hides and shows, if it does.
- Expected: the page never scrolls or zooms; the board stays fully visible and is never covered by the address bar, the notch or the home bar.
- Result: fits (2026-12-03: no scroll, no zoom on pinch or double tap, board stays clear of the bars; a double tap outside the rings places the piece in the ring of that sector, as MOVE-10 says)
