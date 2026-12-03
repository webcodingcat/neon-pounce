# Phase 03 context

Assumptions accepted without a reply (Accept assumptions: yes).

## Assumptions

- Tuning changes only game numbers in the tuning file (level table, generator weights, bonus chances); bots and check limits stay as SPEC.md sets them.
- If no set of game numbers passes all five checks, the phase stops and reports it; bots and limits are not changed.
- Every tuning number changed also goes into SPEC.md "Game rules in numbers" and the README rules.
- Joker and cleaner are drawn flat without glow: joker a white five-pointed star in the centre, a joker in a ring a white wedge with a small star; cleaner a white circle with a diagonal wiper line. Glow and animation come in phase 04.
- Using a cleaner has no own sound or animation in this phase; the tapped ring becomes empty.
- No way to force a bonus piece for the play check; from placement 20 about one piece in twenty is a joker or cleaner.
- SIM-04: a game that never clears a ring counts as later than any other game in the median.
- SIM-06: a tie does not count as a win for the skilled bot. SIM-02: a median of exactly 150 or 300 passes.
- The report has one section per bot setting (median score, median placements, share of moves with empty and full discard stock), the skilled bot's game-length spread, the beginner's first-clear figures, a table of the five checks (measured vs limit) and the tuning values.
- The report is regenerated and committed at the end of the phase; the sign-off (SIM-08) waits with the other manual checks at the end of the milestone and is then recorded in DECISIONS.md.
- README "How to play" gains short lines on joker, cleaner and forgiving start; the README simulation section describes both bots, the dial, the checks and the report. In-game "How to play" stays in phase 05.

## Technical choices

- `src/core/draw.ts` is replaced by a bag-based draw returning the piece plus new bags and `lastWasBonus`; `newGame` and `endTurn` both use it. Position weights are computed on the rings after the move, including any clear.
- Before placement 20 and right after a bonus piece no bonus roll; otherwise one `rng.next()` gives a joker below `jokerChance` and a cleaner below `jokerChance + cleanerChance`. A bonus spawn draws no position or colour and leaves both bags unchanged.
- Weighted position draw: one `rng.next()` times the total weight, walking bag entries in order. The colour bag refills when empty or when the level's colour count at spawn differs from the previous level's.
- A joker tap uses the normal placement path into the first free slot from position 0. A cleaner tap emits `cleaned`, then `ringCleared` (byCleaner true, points 0, singleColour false, combo unchanged) only if the ring held a piece; it counts as a placement, so a level-up can follow.
- Bots: `skilledBot(dial)` in `sim/bots.ts`; exponential thinking time `-mean × ln(1 − u)`; `playGame` ticks the smaller of thinking time (at least the grace) and the remaining timer, re-thinks with half the time after a mis-tap, and thinks about the first piece too.
- `runSuite` plays the beginner, then skilled at dial 0, 0.25, 0.5, 0.75 and 1 (beginner stays `configs[0]`). `evaluateChecks` moves to `sim/checks.ts`; `sim/checks.test.ts` runs the suite once with one test per SIM-02 to SIM-07. SIM-05 passes when a middle setting reaches the highest median score, ties with an end included.
- No save format change: `positionBag`, `colourBag` and `lastWasBonus` already exist in `GameState`.

## Questions

- none
