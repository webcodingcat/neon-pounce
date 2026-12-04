# DECISIONS DONE

Entries from DECISIONS.md that a later entry revoked or changed, moved here
unchanged; the later entry names them under `Replaces:`. Newest first. No
skill reads this file; it keeps the history for looking things up.

## 2026-12-04 F1 chiptune details

- Type: decision
- Phase: phase F1
- What: The music runs over Am-G-F-E with E major, the layer name `pulseBass` stays for the level-10 sixteenths of arpeggio and bass, and the README names no bpm figures.
- Why: SPEC gives only chord names, a run may not rename an interface, and DOC-02 allows only tuning numbers in the README rules.
- Cost of change: low

## 2026-12-04 F1 music layer names

- Type: decision
- Phase: phase F1
- What: Game music layers are `MusicLayer = "hihat" | "arp2" | "pulseBass"`, with `Music.startMenu()` and `Music.setUrgent()`; palettes also export `PALETTE_IDS` and `PALETTE_NAMES`.
- Why: They name the layers of SPEC.md "Sound" and the order and names of the palettes.
- Cost of change: low

## 2026-12-03 Sound is synthesised at runtime

- Type: decision
- Phase: spec
- What: Music and effects are generated with Web Audio at runtime, without audio files; where available `navigator.audioSession.type = "playback"` keeps the iPhone silent switch from muting the game, so the in-game mute switch is the control.
- Why: No licence questions, nothing to precache for offline play; the silent-switch behaviour on current iOS is unverified and is checked in the phase 04 play session.
- Cost of change: low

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

## 2026-12-03 Bot parameters and check limits

- Type: assumption
- Phase: spec
- What: Bots as in SPEC.md "Simulation" (thinking times 600+500 ms and 900+1200 ms, error rates 2 % and 8 %, beginner takes the fullest fitting ring with probability 0.55 and ignores colour, skilled dial 0/0.25/0.5/0.75/1 with discard threshold `Math.round(5 × (1 − d))`), seeds 1–200; limits: first ring median ≤ 15 placements with 5–25 % later than 20 or never, skilled beats beginner in ≥ 90 % of seeds.
- Why: Example values of decisions/soft-goals.md, changed where the feasibility check refuted them: a beginner spreading over all rings clears its first ring only at about placement 26 whatever the numbers, and "median ≤ 12" with "≥ 5 % later than 20" left no room; the changed bot and limit passed on four seed ranges (E1). Bots are not calibrated (IDEA.md).
- Cost of change: low

## 2026-12-03 Beginner goal is a median

- Type: decision
- Phase: idea
- What: "Beginners reach at least level 4" holds in the median of the beginner bot's games.
- Why: The user chose it; same measure as the goal for skilled players.
- Cost of change: low
