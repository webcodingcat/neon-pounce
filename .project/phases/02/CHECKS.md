# CHECKS: phase 02 Full rules

## PLAY-02 On the user's phone a game with the full rules runs up to game over, and timer, penalties, lives and levels are noticeable.

- Start: `npm run dev:phone` on the computer, then open the printed "Network" address (`http://<your-ip>:5173/neon-pounce/`) in the phone's browser.
- Setup: phone and computer in the same network; nothing else. Claude can start the server for you.
- Steps: 1. On the start screen check title, "Think fast!", best score ("—" the first time) and tap "Play". 2. Place the first segment without hurry (it has no timer), then watch the ring around the centre disc shrink for the next ones. 3. Tap a ring whose matching slot is taken and watch the timer ring jump. 4. Swipe across the board a few times and watch the discard slots at the top empty; swipe once more with no discards left. 5. Let one segment run out of time. 6. Keep playing and watch the score, "LV" and, after two ring clears in a row, "×2" under the score; fill a ring with one colour and watch a discard come back. 7. Play on until the last heart is gone, then tap "Again", later "Menu".
- Expected: the timer ring is full for each new segment, shrinks clockwise and turns red in the last second; a mis-tap visibly cuts it; a swipe uses a discard, and with none left costs a heart; a timeout costs a heart; the score rises with every placement and more with a ring clear; "LV" rises after 25 placements and the game gets faster and more colourful; at the third lost heart the game over screen shows score, best, level, single-colour rings and longest combo ("New best!" when beaten); "Again" starts a new game at once with 3 hearts and 3 discards, "Menu" shows the start screen with the new best.
- Result: fits (2026-12-04, best score reached 10686)
