# CHECKS: phase 03 Generator, bonus pieces and balance

## BONUS-04 Joker and cleaner show as symbols of their own, never as wedges, and are recognisable at a glance.

- Start: `npm run dev:phone` on the computer, then open the printed "Network" address (`http://<your-ip>:5173/neon-pounce/`) in the phone's browser.
- Setup: phone and computer in the same network. Bonus pieces cannot be forced; they appear in normal play from placement 20 on (about one piece in twenty), so plan for a game of 40 to 80 placements. Claude can start the server for you.
- Steps: 1. Tap "Play" and place pieces as usual. 2. After about 20 placements watch the centre for a piece that is not a coloured wedge. 3. When a white five-pointed star appears (joker), tap a ring that still has a free slot and look at where it lands. 4. When a white circle with a diagonal line appears (cleaner), tap a ring that holds a few pieces. 5. Keep playing until you have seen each symbol at least once.
- Expected: the joker is a white star in the centre, clearly different from the coloured wedges; after the tap it sits in the ring as a white wedge with a small dark star, in the first free slot clockwise from 1 o'clock. The cleaner is a white circle with a diagonal wiper line in the centre; after the tap the chosen ring is empty, the score does not change and no discard comes back. Both are recognisable at a glance without reading anything. Glow and animation come later (phase 04).
- Result: fits (2026-12-04)

## SIM-08 The user signs off the report on the discard stock and the spread of the game length.

- Start: open `sim/report.md` in the repository (or run `npm run sim`, which writes it again and prints the five checks).
- Setup: none; the report in the repository is current.
- Steps: 1. In each section "skilled (dial …)" read the share of moves with an empty and with a full discard stock. 2. In "skilled (dial 0.5)" read the spread of the game length (min, quartiles, median, max of placements). 3. In "beginner" read the first-clear figures. 4. Look at the table under "Checks": all five show "pass". 5. Decide whether the discard stock is neither always empty nor always full, and whether the game lengths vary enough to feel different from game to game.
- Expected: all five checks pass; a careful player (dial 0.5) lasts about 218 placements in the median with a visible spread; neither empty nor full discard stock dominates at any dial setting. If the figures are acceptable, say so and the sign-off is recorded in DECISIONS.md; otherwise describe what should change.
- Result: fits (2026-12-04, signed off by the user)
