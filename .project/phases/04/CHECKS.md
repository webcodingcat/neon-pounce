# CHECKS: phase 04 Neon look and sound

All four checks run in the same session on the phone; start once and go through them in order.

## AV-01 Board, segments, timer arc, flight into the slot and ring clearing have the neon-glow look of UI-SPEC.md.

- Start: `npm run dev:phone` on the computer, then open the printed "Network" address (`http://<your-ip>:5173/neon-pounce/`) in the phone's browser.
- Setup: phone and computer in the same network. Claude can start the server for you.
- Steps: 1. Tap "Play". 2. Look at the six rings and the centre: empty slots are thin outlines without glow, placed segments glow in their colour. 3. Watch the timer arc around the centre disc glow while it shrinks. 4. Tap a ring and watch the segment fly briefly into its slot. 5. Fill a ring and watch it burst; fill one with a single colour and watch it flash white first. 6. Swipe and watch the piece fly off in the swipe direction; mis-tap and watch the ring shake red.
- Expected: dark background with glowing neon segments, a glowing timer arc, short animations (about a tenth to a third of a second) that never hold up the next piece; joker and cleaner also glow.
- Result: fits (2026-12-04; ring spacing and yellow/lime contrast reported as separate findings)

## AV-02 The game runs smoothly on the user's phone, also in level 12.

- Start: as AV-01.
- Setup: none; reaching level 12 takes a long game (the level rises every 25 placements up to the level table's end), so take your time.
- Steps: 1. Play a long game and watch "LV" in the bar above the board. 2. While several rings are full of glowing segments and animations run, watch whether the board moves smoothly. 3. Note the highest level you reach if it is below 12.
- Expected: no visible stutter or delay between tap and response, also at high levels with many glowing segments.
- Result: fits (2026-12-04)

## AV-03 Synthwave music plays during a game and continues after the app returns from the background.

- Start: as AV-01; phone sound on (on an iPhone also try with the silent switch on).
- Setup: the speaker button on the start screen must not be crossed out.
- Steps: 1. On the start screen listen: it is silent. 2. Tap "Play": synthwave music starts. 3. Play a few levels and listen for the tempo to rise slightly. 4. Switch to another app or lock the screen, then come back to the game: it shows the pause screen. 5. Tap "Resume". 6. Play to game over.
- Expected: music only during a game, a little faster at higher levels, back after returning and tapping "Resume" (since phase 05 leaving the app pauses the game), silence at game over.
- Result: fits (2026-12-04; music on the start screen and a more intense music reported as separate findings)

## AV-04 Placement, mis-tap, discard, ring clear, single-colour ring, life lost and game over each have their own sound effect.

- Start: as AV-01.
- Setup: sound on.
- Steps: 1. Place a segment. 2. Tap a ring whose matching slot is taken (mis-tap). 3. Swipe to discard. 4. Fill a ring with mixed colours, then two in a row (combo). 5. Fill a ring with one colour. 6. Let a piece time out (life lost). 7. Lose the last life (game over).
- Expected: seven sounds you can tell apart; the clear sound rises with the combo; the single-colour ring sounds brighter than a normal clear; the last life plays the game over sound instead of the life-lost sound; effects are louder than the music.
- Result: fits (2026-12-04)
