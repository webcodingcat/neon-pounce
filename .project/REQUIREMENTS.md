# REQUIREMENTS: Neon Pounce

One line per requirement: one checkable capability, its goal in IDEA.md, its
test level. IDs are a category prefix and a number; they never change and
are not reused. "(scope)" marks a promise of "Scope of the first version" in
IDEA.md that serves no single numbered goal.

Test levels: `unit` (checked in code), `e2e` (against the real environment
or a browser), `none` (wiring or configuration the tests around it cover),
`manual` (only what no test can judge; the user checks it).

All numbers named below are the starting values in the tuning file
(`src/core/tuning.ts`, see SPEC.md "Game rules in numbers"); tests read them
from there, so tuning never breaks a test.

## Milestone 1

### Move (`MOVE`)

- MOVE-01 A new segment appears in the centre with one of the six slot positions and one of the current level's colours. (scope) [unit]
- MOVE-02 Tapping a ring whose slot at the segment's position is free places the segment in that slot; the position never changes. (6) [unit]
- MOVE-03 Tapping a ring whose slot is taken leaves the segment in the centre and takes 0.5, 1, 2 and then 4 s off the timer for the first, second, third and every further mis-tap on the same segment. (scope) [unit]
- MOVE-04 A swipe with discards in stock throws the segment away and uses one discard. (4) [unit]
- MOVE-05 A swipe with an empty stock gives the segment up and costs a life. (4) [unit]
- MOVE-06 When the timer runs out, including through a mis-tap penalty, the segment is lost and the player loses a life. (scope) [unit]
- MOVE-07 The first segment of a game has no timer; every later one starts with the full timer of the current level. (3) [unit]
- MOVE-08 After a placement, discard or timeout the next segment appears at once, and taps and swipes in its first 100 ms are ignored. (scope) [unit]
- MOVE-09 A ring whose six slots are full clears in the same move. (scope) [unit]
- MOVE-10 A point inside a ring's circle or within 10 CSS px of its edge counts as a tap on that ring (the nearer ring where two overlap); any other point, the centre disc included, is ignored. (scope) [unit]
- MOVE-11 In the browser a tap on a ring places the segment there and a swipe discards it, with touch on a phone and with mouse click and drag on a desktop. (scope) [e2e]
- MOVE-12 A pointer movement counts as a swipe, in any direction, only when it is at least 30 px long, does not end on the ring it started on, and averages at least 0.3 px per ms; every other movement counts as a tap. (scope) [unit]

### Rules (`RULE`)

- RULE-01 A game starts with 3 lives, and a lost life is never restored. (scope) [unit]
- RULE-02 A game starts with 3 discards, and the stock never exceeds 5. (4) [unit]
- RULE-03 Clearing a single-colour ring returns one discard. (4) [unit]
- RULE-04 A ring counts as single-colour when all its non-joker segments have the same colour. (4) [unit]
- RULE-05 The combo counts consecutive placements that clear a ring, at most 6; a placement that clears nothing, a give-up and a timeout reset it, discards and mis-taps leave it unchanged. (4) [unit]
- RULE-06 The game ends when the last life is lost. (scope) [unit]
- RULE-07 A blockade, a position taken in all six rings, gets no warning and no special rule. (scope) [none]

### Levels (`LVL`)

- LVL-01 The level rises with the number of placements by the level table, from 1 to 12, and stays at 12 in endless play. (2) [unit]
- LVL-02 Each level sets the timer (4.5 s down to 2.0 s), the number of colours (2 up to 6) and the multiplier (×1 up to ×3.75) from the level table. (2) [unit]

### Score (`SCORE`)

- SCORE-01 A placement scores 10 × the level multiplier. (scope) [unit]
- SCORE-02 A cleared ring adds 100 × level multiplier × 3 if single-colour × combo. (4) [unit]
- SCORE-03 A ring emptied by the cleaner scores and counts like a ring cleared by a placement (combo +1, points by SCORE-02, single-colour bonus and returned discard only for a full ring); an empty ring scores nothing and leaves the combo unchanged. (5) [unit]
- SCORE-04 The best score stays on the device across games and reloads. (scope) [e2e]

### Bonus segments (`BONUS`)

- BONUS-01 Jokers and cleaners appear at the rates of the tuning file, never before placement 20 and never twice in a row. (5) [unit]
- BONUS-02 A joker lands in every tapped ring, in the first free slot clockwise from 1 o'clock, and counts as any colour. (5) [unit]
- BONUS-03 A cleaner empties the tapped ring. (5) [unit]
- BONUS-04 Joker and cleaner show as symbols of their own, never as wedges, and are recognisable at a glance. (6) [manual]

### Generator (`GEN`)

- GEN-01 Positions come from a shuffled bag holding each position twice, weighted towards positions that are free in more rings. (5) [unit]
- GEN-02 During the forgiving start (the first 30 placements) a position taken in all six rings is never drawn. (3) [unit]
- GEN-03 Colours come from a shuffled bag holding each colour of the current level twice. (5) [unit]
- GEN-04 The same seed and the same inputs give exactly the same game. (scope) [unit]

### Simulation (`SIM`)

- SIM-01 `npm run sim` plays the bots against the headless rules on fixed seeds and writes the report to `sim/report.md`. (scope) [unit]
- SIM-02 Check goal 1: the median number of placements of the skilled bot at the middle dial setting lies between 150 and 300. (1) [unit]
- SIM-03 Check goal 2: the beginner bot reaches at least level 7 in the median. (2) [unit]
- SIM-04 Check goal 3: the beginner bot clears its first ring within 15 placements in the median, and 5 to 25 % of its games clear the first ring later than placement 20 or never. (3) [unit]
- SIM-05 Check goal 4a: of the five dial settings 0, 0.25, 0.5, 0.75 and 1, the best median score lies at 0.25, 0.5 or 0.75. (4) [unit]
- SIM-06 Check goal 5: on the same seed the skilled bot scores more than the beginner bot in at least 90 % of seeds. (5) [unit]
- SIM-07 The report lists, per dial setting, the share of moves with an empty and with a full discard stock, and the spread of the skilled bot's game length (quartiles, minimum, maximum). (4, 5) [unit]
- SIM-08 The user signs off the report on the discard stock and the spread of the game length. (4, 5) [manual]
- SIM-09 The simulation checks run with the unit tests in CI. (scope) [none]

### Screens (`UI`)

- UI-01 During a game the screen shows score, level, lives, discards and the current combo. (scope) [e2e]
- UI-02 At game over the screen shows score, best score, level, number of single-colour rings and longest combo, and "Again" starts a new game at once. (scope) [e2e]
- UI-03 "How to play" is reachable from the start screen and from the pause screen, is in English and opens with the position sentence. (6) [e2e]
- UI-04 A test person who has not seen the game reads the position sentence and plays without reading the position as a direction. (6) [manual]
- UI-05 The game fills a phone screen in portrait without scrolling or zooming. (scope) [e2e]
- UI-06 "Menu" on the pause screen ends the game without a game-over view and without changing the best score, removes the saved game and shows the start screen. (scope) [e2e]
- UI-07 "How to play" is a sequence of pages, each with a picture in the game look, that covers placing, mis-taps, discarding, clearing with single-colour and combo, the joker and the cleaner; "Next" and "Back" move between the pages. (6) [e2e]
- UI-08 The user finds the "How to play" pages clear, the pictures of joker and cleaner included. (6) [manual]

### Look and sound (`AV`)

- AV-01 Board, segments, timer arc, flight into the slot and ring clearing have the neon-glow look of UI-SPEC.md. (scope) [manual]
- AV-02 The game runs smoothly on the user's phone, also in level 12. (scope) [manual]
- AV-03 Music plays during a game and continues after the app returns from the background. (scope) [manual]
- AV-04 Placement, mis-tap, discard, ring clear, single-colour ring, life lost and game over each have their own sound effect. (scope) [manual]
- AV-05 A mute switch silences music and effects at once and is remembered across reloads. (scope) [e2e]
- AV-07 From the first tap a calm menu loop plays on the start, pause and game-over screens and their views, gives way to the game music while a game runs, and falls silent while the page is in the background. (scope) [manual]
- AV-08 The game music rises in tempo from 120 bpm at level 1 to 140 bpm at level 12 and adds layers as the level rises. (scope) [unit]
- AV-09 The game music builds tension: the user finds it driving in high levels and when the timer runs short. (scope) [manual]
- AV-10 The palette choice in the "Settings" view offers the palettes Arcade, Candy and Signal; the chosen one colours all segments at once and is remembered across reloads; Arcade is the default. (scope) [e2e]
- AV-11 In each of the three palettes the user tells all six colours apart at a glance on the phone. (scope) [manual]

### Pause and saving (`SAVE`)

- SAVE-01 The pause button stops the timer and hides the board until the player resumes. (scope) [e2e]
- SAVE-02 When the page goes to the background a running game pauses the same way. (scope) [e2e]
- SAVE-03 After a reload or a discarded tab a running game resumes paused in exactly the state it had. (scope) [e2e]
- SAVE-04 A save of an unknown version or a damaged save is dropped without an error, and the start screen appears. (scope) [unit]

### Offline and install (`PWA`)

- PWA-01 Once loaded, the game loads again and plays without a network connection. (scope) [e2e]
- PWA-02 A workflow builds the site, with a `version.json` holding the version of `package.json`, and deploys it to GitHub Pages on every push to `main`. (scope) [none]

### Play sessions (`PLAY`)

- PLAY-01 On the user's phone the board fits the screen and taps hit the intended ring reliably. (scope) [manual]
- PLAY-02 On the user's phone a game with the full rules runs up to game over, and timer, penalties, lives and levels are noticeable. (scope) [manual]

### Documentation (`DOC`)

They hold at the close of every phase, measured against what is built so
far, and belong to no single phase.

- DOC-01 Every script in `package.json` is described in the developer section of README.md. [unit]
- DOC-02 Every number in the rules section of README.md matches the tuning file. [unit]
- DOC-03 Every relative link in README.md resolves to a file in the repository. [unit]
- DOC-04 Every number the in-game "How to play" states comes from the tuning file, so changing a tuning value changes the text. [unit]

## Milestone 2

### Levels (`LVL`)

- LVL-03 The user finds that the first levels of the faster start (LVL-02) pick up pace quickly enough on the phone. (2) [manual]

### Look and sound (`AV`)

- AV-06 A "Reduced effects" switch in the "Settings" view; while it is on, the board draws without glow and without the placement flight, mis-tap ring shake, ring burst, discard flight, score pop-up and board shake; it starts on when the device asks for reduced motion until the player sets it, and the choice is remembered across reloads. (scope) [e2e]
- AV-12 A "Settings" view, reachable from the start screen and the pause screen, holds the palette choice and the switches "Music" and "Sound effects", and returns to the screen it was opened from. (scope) [e2e]
- AV-13 The "Music" switch silences only the music and the "Sound effects" switch only the effects; both are on by default and remembered across reloads, and the speaker button still silences everything at once. (scope) [e2e]
- AV-14 Where the device can vibrate, a mis-tap, a lost life and a cleared ring each give a short vibration of their own while the "Vibration" switch in the "Settings" view is on (on by default, remembered); where it cannot, the switch is not shown. (scope) [unit]
- AV-15 A cleared ring bursts with a stronger flash, the points it scored rise from the ring, a lost life shakes the board briefly, and the user finds this satisfying and still smooth on the phone. (scope) [manual]

## Later

What the target vision in IDEA.md will need, not built yet. No test level
until a milestone takes it in.

- STORE-01 The game is packaged as an Android app for the Play Store.
- STORE-02 The game is packaged as an iOS app for the App Store.

## Out of scope

| What | Why |
|------|-----|
| Account, server, online leaderboard, tracking | Non-goal "No account, no server, no tracking" |
| Points or bonuses for fast placement | Non-goal "Speed is never rewarded" |
| Landscape or desktop layout, keyboard or gamepad input | Non-goal: portrait, tap and swipe only |
| Ads, purchases, multiplayer | Non-goal (assumption) |
| Further languages, colour-blind mode, daily challenge, achievements, statistics, colour themes beyond the three palettes | "Possible later" in IDEA.md; the architecture keeps them open |
| Automatic parameter search | Rejected in decisions/simulation-role.md |
| Bots calibrated against real games | decisions: bots use assumed parameters |

## Coverage

| Requirement | Phase | Done |
|-------------|-------|------|
| MOVE-01 | 01 | yes |
| MOVE-02 | 01 | yes |
| MOVE-03 | 02 | yes |
| MOVE-04 | 02 | yes |
| MOVE-05 | 02 | yes |
| MOVE-06 | 02 | yes |
| MOVE-07 | 02 | yes |
| MOVE-08 | 02 | yes |
| MOVE-09 | 01 | yes |
| MOVE-10 | 01 | yes |
| MOVE-11 | 02 | yes |
| MOVE-12 | 02, F1 | yes |
| RULE-01 | 02 | yes |
| RULE-02 | 02 | yes |
| RULE-03 | 02 | yes |
| RULE-04 | 02 | yes |
| RULE-05 | 02 | yes |
| RULE-06 | 02 | yes |
| RULE-07 | 02 | yes |
| LVL-01 | 02 | yes |
| LVL-02 | 02, 06 | yes |
| SCORE-01 | 02 | yes |
| SCORE-02 | 02 | yes |
| SCORE-03 | F1 | yes |
| SCORE-04 | 02 | yes |
| BONUS-01 | 03 | yes |
| BONUS-02 | 03 | yes |
| BONUS-03 | 03 | yes |
| BONUS-04 | 03 | yes |
| GEN-01 | 03 | yes |
| GEN-02 | 03 | yes |
| GEN-03 | 03 | yes |
| GEN-04 | 01 | yes |
| SIM-01 | 01 | yes |
| SIM-02 | 03 | yes |
| SIM-03 | 03, 06 | yes |
| SIM-04 | 03 | yes |
| SIM-05 | 03 | yes |
| SIM-06 | 03 | yes |
| SIM-07 | 03 | yes |
| SIM-08 | 03 | yes |
| SIM-09 | 01 | yes |
| UI-01 | 02 | yes |
| UI-02 | 02 | yes |
| UI-03 | 05 | yes |
| UI-04 | 05 | yes |
| UI-05 | 01 | yes |
| UI-06 | F1 | yes |
| UI-07 | F1 | yes |
| UI-08 | F1 | yes |
| AV-01 | 04 | yes |
| AV-02 | 04 | yes |
| AV-03 | 04 | yes |
| AV-04 | 04 | yes |
| AV-05 | 04 | yes |
| AV-07 | F1 | yes |
| AV-08 | F1 | yes |
| AV-09 | F1 | yes |
| AV-10 | F1, 07 | yes |
| AV-11 | F1 | yes |
| SAVE-01 | 05 | yes |
| SAVE-02 | 05 | yes |
| SAVE-03 | 05 | yes |
| SAVE-04 | 05 | yes |
| PWA-01 | 05 | yes |
| PWA-02 | 01 | yes |
| PLAY-01 | 01 | yes |
| PLAY-02 | 02 | yes |
| LVL-03 | 06 | manual check open |
| AV-12 | 07 | yes |
| AV-13 | 07 | yes |
| AV-06 | 08 | yes |
| AV-14 | 08 | yes |
| AV-15 | 08 | yes |
| DOC-01 | all | |
| DOC-02 | all | |
| DOC-03 | all | |
| DOC-04 | all | |
