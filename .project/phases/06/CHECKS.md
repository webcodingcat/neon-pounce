# CHECKS: phase 06

## LVL-03 The user finds that the first levels of the faster start (LVL-02) pick up pace quickly enough on the phone.

- Start: `npm run dev:phone`, then open the printed network URL (for example `http://192.168.178.68:5173/neon-pounce/`) on the phone.
- Setup: none; a new game starts from level 1.
- Steps: 1. Tap "Play" and play the first three levels. 2. Watch the timer arc and the level in the bar on top. 3. Optionally open `sim/report.md` to see the new simulation numbers (beginner median level 8).
- Expected: level 1 gives 4.5 s per piece, level 2 comes after 8 placed pieces and level 3 after 18; the start no longer drags.
- Result: open
