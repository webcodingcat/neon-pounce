# CHECKS: phase 05 Pause, saving, how to play and offline

## UI-04 A test person who has not seen the game reads the position sentence and plays without reading the position as a direction.

- Start: `npm run dev:phone` on the computer, then open the printed "Network" address (`http://<your-ip>:5173/neon-pounce/`) on the phone; hand the phone to the test person on the start screen.
- Setup: a person who has never seen the game; phone and computer in the same network. Claude can start the server for you. Have paper ready to count taps.
- Steps: 1. Ask the person to tap "How to play" and read it once (it opens with "Each piece keeps its spot — you only choose the ring."), then tap "Back". 2. Ask them to tap "Play" and play one game; do not explain anything. 3. During the first 20 moves, count how often they tap the ring that lies in the direction the piece points to, instead of a ring where its spot is free. 4. After the game ask them in their own words how a piece is placed.
- Expected (passed): in the first 20 moves the person taps the ring in the piece's pointing direction at most once, and afterwards says that they choose the ring and the spot stays the same (SPEC.md "Manual test with a test person"). Write down the count and their words in the result.
- Result: fits (2026-12-04, passed with a test person)
