# DECISIONS DONE

Entries from DECISIONS.md that a later entry revoked or changed, moved here
unchanged; the later entry names them under `Replaces:`. Newest first. No
skill reads this file; it keeps the history for looking things up.

## 2026-12-04 Menu music and more intense game music

- Type: change
- Phase: feedback
- What: A calm menu loop plays on the start screen and its views; the game loop runs from 110 to 150 bpm, adds layers at levels 4, 7 and 10 and a driving tick while less than a third of the timer is left (SPEC.md "Sound").
- Why: The user wanted music on the start screen and found the game music too plain to add stress.
- Cost of change: low

## 2026-12-03 Combo, cleaner and joker details

- Type: assumption
- Phase: spec
- What: A placement without a clear, a give-up and a timeout reset the combo; the cleaner counts as a placement but scores nothing, returns no discard and keeps the combo; the joker fills the first free slot clockwise from 1 o'clock; bonus pieces have the timer like any piece and appear at 3 % (joker) and 2 % (cleaner) from placement 20, never twice in a row.
- Why: Simplest rules that keep the cleaner a rescue rather than a score source and the joker predictable (decisions/joker-landing.md).
- Cost of change: low

## 2026-12-03 Tap sector and gesture threshold

- Type: decision
- Phase: spec
- What: A tap anywhere in a ring's 60° sector outside the centre disc hits that ring; movements under 30 CSS px are taps, longer ones swipes in any direction.
- Why: Large targets under time pressure on a phone; a direction-free swipe is the simplest to learn.
- Cost of change: low

