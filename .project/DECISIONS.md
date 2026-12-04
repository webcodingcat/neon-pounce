# DECISIONS

Every decision Claude takes without asking, and every assumption, is recorded
here, as long as it holds. Newest entries first.

Format:

## <date> <short title>

- Type: decision | assumption | change | approval
- Phase: idea | spec | phase <id> | change | feedback | upgrade
- What: <one sentence>
- Why: <one sentence>
- Cost of change: low | medium | high
- Replaces: <date> <title of the earlier entry>   (only if it replaces one)

The cost is high when a later change needs a migration or breaks something
others already use: data schema, file and save formats, public URLs and
interfaces, authentication. Claude never takes such decisions alone. They are
taken with the approval of the spec or by an answer from the user.

An entry that revokes or changes an earlier one states in full what holds
now, names the earlier entry under `Replaces:`, and the earlier entry moves
unchanged to DECISIONS-DONE.md, so this file holds only what is valid.

Keep entries short and their titles telling: phases find the entries
they need by their titles and do not read this file in full. Details belong
in ARCHITECTURE.md or the plan.

## 2026-12-04 Effect timings and live previews

- Type: decision
- Phase: phase 08
- What: Every clear flashes white for the first 30 % of its 400 ms (a single-colour clear adds a wider flash in its colour), the pop-up fades as 1 − p², the shake is (1 − p)·6·cos(8πp) in x and half as a sine in y, sprites without glow get no padding, and the Settings palette previews redraw at once when "Reduced effects" changes.
- Why: These fit SPEC "Settings and effects" and keep the E16 checks reliable.
- Cost of change: low

## 2026-12-04 Phase 08 test levels

- Type: decision
- Phase: phase 08
- What: The hidden Vibration switch (AV-14) is tested through a pure `switchLabels(canVibrate)` in settings.ts, AV-14 defaults get a Storage/AV_14 unit row, the frame-by-frame animation check runs in mobile-chromium only, and the how-to-play pictures without glow get no row.
- Why: Vitest runs without a DOM, and AV-06 promises the reduced look only for the board.
- Cost of change: low

## 2026-12-04 Reduced effects resolved at boot

- Type: decision
- Phase: phase 08
- What: `main.ts` writes the resolved reduced-effects value into its live Settings object without saving it, so views read a plain boolean and storage keeps null until the player sets the switch.
- Why: The views need no knowledge of the device setting.
- Cost of change: low

## 2026-12-04 Board shake inside the canvas

- Type: decision
- Phase: phase 08
- What: `drawBoard` applies the shake by drawing everything after the background fill with a layout whose centre is moved by `offset(now)` of the animation list, which also gains `setReduced`.
- Why: A CSS transform is invisible to the pixel checks (E16) and a translate would be lost to the absolute `setTransform` calls of sprites and animations.
- Cost of change: low

## 2026-12-04 Settings view layout and state

- Type: decision
- Phase: phase 07
- What: Palettes sit side by side with the name below the preview, the Settings overlay scrolls when taller than the screen, and `main.ts` keeps one `Settings` object from `loadSettings()` as the live state.
- Why: UI-SPEC "Settings" asks for the preview layout, and one object avoids reading storage for every switch.
- Cost of change: low

## 2026-12-04 Phase 07 settings wiring

- Type: decision
- Phase: phase 07
- What: `showSettings` gets only the palette and the two sound switches now (phase 08 appends the rest), `createSound(muted)` keeps its signature with `main.ts` applying the stored switches through `setMusicOn`/`setEffectsOn`, and "Settings" sits on the pause screen between "How to play" and "New game".
- Why: Phase 07 builds only the two switches, and extending later breaks no interface.
- Cost of change: low

## 2026-12-04 Phase 06 closed before its manual check

- Type: decision
- Phase: phase 06
- What: Phase 06 was merged into wcc/milestone-2 with LVL-03 still open; the check waits in STATUS.md for the end of the milestone.
- Why: OPTIONS.md says "Chain phases: yes" and "Manual checks: at the end".
- Cost of change: low

## 2026-12-04 Phase 06 changes all balance values in one plan

- Type: decision
- Phase: phase 06
- What: One plan sets the level table, the beginner thinking mean and the SIM-03 limit and regenerates sim/report.md; the documentation plan updates the README level table, the quoted `npm run sim` output, the beginner thinking time and the SIM-03 line, and SIM-08 is not asked again.
- Why: The values only pass the simulation together (E14), and the README passages would otherwise describe the old bot.
- Cost of change: low

## 2026-12-04 Beginners reach level 7

- Type: change
- Phase: phase 06
- What: Goal 2 rises to "beginners reach at least level 7 in the median", checked by SIM-03 on the beginner bot's games, and the beginner bot thinks 900 ms + exponential with mean 700 ms; the other bot values and check limits stay as in SPEC.md "Simulation" (skilled 600+500 ms, error rates 2 % and 8 %, beginner fill probability 0.55, skilled dial and discard threshold, seeds 1-200, first ring median <= 15 with 5-25 % late, skilled beats beginner in >= 90 % of seeds).
- Why: With the faster start the beginner bot reached only level 3 (E13); the user said a beginner should reach at least level 7 and chose the faster bot, which passes all checks on four seed ranges (E14).
- Cost of change: low
- Replaces: 2026-12-03 Bot parameters and check limits; 2026-12-03 Beginner goal is a median

## 2026-12-04 Milestone 2: polish and balance

- Type: change
- Phase: change
- What: Milestone 2 brings a faster start (level 1 with 4.5 s, level 2 at placement 8, level 3 at 18), a "Settings" view replacing "Colours" and reachable from the pause screen with separate on/off switches for music and effects, "Reduced effects" that follows the device's reduced-motion setting until set, vibration on mis-tap, lost life and cleared ring, and a bigger clear burst with score pop-up and board shake.
- Why: The user chose polish and balance from the target vision and found the start too slow.
- Cost of change: low

## 2026-12-04 Settings stay in format 1

- Type: decision
- Phase: change
- What: The new switches are optional fields of the existing `neon-pounce:settings` object, still `format: 1`, with defaults for missing fields, so settings saved by v1.0.0 keep working.
- Why: Extending the object needs no migration and breaks no saved data.
- Cost of change: low

## 2026-12-04 Swipe tolerance

- Type: change
- Phase: feedback
- What: A swipe needs at least 30 px, must not end on the ring it started on and must average at least 0.3 px per ms; everything else is a tap on the ring under the touch-down point.
- Why: In the rush the user often slid a finger slightly while tapping and threw pieces away by accident; the user chose "stay in the ring plus flick".
- Cost of change: low

## 2026-12-04 Fresh audio context after the background

- Type: decision
- Phase: feedback
- What: When the page is hidden the game closes its audio context, and on return (and on the next tap if needed) it creates a fresh one with the current mute setting instead of resuming the old one; a suspended context younger than about 1 s only gets `resume()` again, so the two `unlock()` calls of one tap keep it.
- Why: On the user's iPhone the interrupted context never resumed after Safari came back from the background, so the game stayed silent until a reload.
- Cost of change: low

## 2026-12-04 No playback audio session

- Type: change
- Phase: feedback
- What: Music and effects are generated with Web Audio at runtime, without audio files; the game sets no `navigator.audioSession.type`, so the iPhone silent switch mutes it like other web pages and iOS stops its audio in the background.
- Why: With `"playback"` Safari kept the music running, slowed down, in the background on the user's iPhone even after the visibility fix; the user chose to drop the mode.
- Cost of change: low
- Replaces: 2026-12-03 Sound is synthesised at runtime

## 2026-12-04 Bass octave jumps instead of the hi-hat

- Type: change
- Phase: feedback
- What: Game music layers are `MusicLayer = "bassOctaves" | "arp2" | "fastArp"` (bass in octave sixteenths from level 4, second arpeggio from 7, main arpeggio in sixteenths from 10) over Am-G-F-E with E major, and the README names no bpm figures; with `Music.startMenu()` and `Music.setUrgent()`; palettes also export `PALETTE_IDS` and `PALETTE_NAMES`.
- Why: The user disliked the ticking hi-hat from level 4 and chose bass octave jumps.
- Cost of change: low
- Replaces: 2026-12-04 F1 music layer names; 2026-12-04 F1 chiptune details

## 2026-12-04 F1 cleaner earns clear points only

- Type: decision
- Phase: phase F1
- What: A cleaner on a non-empty ring scores the clear points only, without the placement points, using the multiplier before any level-up it causes.
- Why: SPEC says an empty ring scores nothing, and a placement uses the multiplier before its level-up.
- Cost of change: low

## 2026-12-04 F1 iPhone background music fix

- Type: decision
- Phase: phase F1
- What: On hidden the sound stops the sequencer and suspends the audio context, reads the visibility live, and `pagehide` silences it too; the proof is the user's AV-07 re-check on the phone.
- Why: Playwright has no real iPhone and the visibility override already passes with the old code.
- Cost of change: low

## 2026-12-04 Cleaner scores like a cleared ring

- Type: change
- Phase: feedback
- What: A placement without a clear, a give-up and a timeout reset the combo; a cleaner counts as a placement, and on a ring with at least one segment it counts as a clear (combo +1, points of SCORE-02, single-colour bonus and returned discard only for a full ring), while on an empty ring it scores nothing and keeps the combo; the joker fills the first free slot clockwise from 1 o'clock; bonus pieces have the timer like any piece and appear at 3 % (joker) and 2 % (cleaner) from placement 20, never twice in a row.
- Why: The user found a cleaner that scores nothing pointless and chose that it scores like a normal clear.
- Cost of change: low
- Replaces: 2026-12-03 Combo, cleaner and joker details

## 2026-12-04 Chiptune music, menu loop on pause and game over, silence in the background

- Type: change
- Phase: feedback
- What: Menu and game music are chiptune-arcade loops (SPEC.md "Sound"): the menu loop plays on the start, pause and game-over screens and their views, the game loop runs from 120 to 140 bpm with layers at levels 4, 7 and 10 and a tick while less than a third of the timer is left, and no music plays or is scheduled while the page is hidden.
- Why: The user found the synthwave harmony working against the rising beat, chose the chiptune direction from three demos, wanted the menu music on pause and game over, and heard the music go on slowed down in the background on the iPhone.
- Cost of change: low
- Replaces: 2026-12-04 Menu music and more intense game music

## 2026-12-04 Milestone tag moved to the end of F1

- Type: decision
- Phase: phase F1
- What: The local, never pushed tag `wcc-milestone-1` is recreated on the merge of F1, because F1 belongs to milestone 1.
- Why: The tag must keep the finished milestone with all its phase folders, which /wcc:release removes.
- Cost of change: low

## 2026-12-04 F1 How-to-play pictures in render/pictures.ts

- Type: decision
- Phase: phase F1
- What: The pictures of "How to play" are drawn by a new `render/pictures.ts` (`drawHowToPicture`), not in the screen file.
- Why: Drawing stays inside `render/` and the screen file stays small.
- Cost of change: low

## 2026-12-04 F1 tests: AV-10 on the centre segment, UI-06 in its own spec

- Type: decision
- Phase: phase F1
- What: AV-10 is proved by sampling the centre segment as E11 says, with a colour index other than 1; UI-06 is tested in a new `e2e/pause.spec.ts`.
- Why: The centre is the point E11 validated, and ring sprites come from the same sprite set.
- Cost of change: low

## 2026-12-04 F1 manual checks for look and sound

- Type: decision
- Phase: phase F1
- What: The wider ring gaps, menu music, music tension, colour distinction and the How-to-play pages are checked by the user (AV-01, AV-07, AV-09, AV-11, UI-08), the rest by tests.
- Why: No test can judge a look or a feel.
- Cost of change: low

## 2026-12-04 Three selectable colour palettes, Arcade by default

- Type: change
- Phase: feedback
- What: The single segment palette is replaced by three palettes (Arcade, Candy, Signal, UI-SPEC.md "Colours") chosen in a "Colours" view on the start screen; the choice is stored as an optional `palette` field in the settings key, whose `format` stays 1, and a missing or unknown value means Arcade.
- Why: The user could hardly tell yellow from lime and asked for bold colours and a choice between the three proposals shown.
- Cost of change: medium

## 2026-12-04 Menu button on the pause screen discards the game

- Type: change
- Phase: feedback
- What: "Menu" on the pause screen ends the game without a game-over view and without touching the best score, removes the save and shows the start screen.
- Why: The user missed a way to abandon a game and chose to discard it rather than score it.
- Cost of change: low

## 2026-12-04 How to play as short pages with pictures

- Type: change
- Phase: feedback
- What: "How to play" becomes eight short pages, each with a picture drawn by the board renderer and at most three lines, joker and cleaner on pages of their own; this replaces the "at most eight short lines" rule.
- Why: The user found the text too thin and wanted pictures and the bonus pieces explained.
- Cost of change: low

## 2026-12-04 Wider gaps between the rings

- Type: decision
- Phase: feedback
- What: Ring centres move to 35 % of the board size from the centre and the ring radius shrinks to 14 %, leaving a 7 % gap between neighbouring rings.
- Why: The user found the board cramped; the outer edge stays at 49 % so the board keeps its size.
- Cost of change: low

## 2026-12-04 Simulation report signed off

- Type: approval
- Phase: feedback
- What: The user signed off `sim/report.md` (discard stock per dial setting and the spread of the game length) as committed at the close of phase 03.
- Why: SIM-08 asks for the user's sign-off; the figures show no dominant play style and enough spread.
- Cost of change: low

## 2026-12-04 Phase 05 closed before its manual check

- Type: decision
- Phase: phase 05
- What: Phase 05 was merged although ROADMAP.md says it stops for a manual check; the test with a test person (UI-04) waits with the other checks at the end of milestone 1.
- Why: The options say Chain phases: yes and Manual checks: at the end.
- Cost of change: low

## 2026-12-04 Extra save points and paused frame loop

- Type: decision
- Phase: phase 05
- What: The game is also saved when a new game starts, on "Resume" and after a restore; while paused the frame loop keeps the last timestamp without ticking, so the first frame after "Resume" counts fully and a restore consumes one base frame.
- Why: "New game" must replace an abandoned save, a restored save must equal the paused game, and the e2e mirror of the timer expects this frame order.
- Cost of change: low

## 2026-12-04 Pause view layout details

- Type: decision
- Phase: phase 05
- What: The hidden board is the class `board-hidden` on `#board`, the HUD has an 8 px column gap and a 4 px gap in its right group, and e2e lookups of "Play" use `exact: true`.
- Why: "How to play" also matched "Play", and at 360 px the pause button pushed "LV" against the discard slots.
- Cost of change: low

## 2026-12-04 Service worker claims the first visit

- Type: decision
- Phase: phase 05
- What: The service worker sets `clientsClaim: true` without `skipWaiting`, the maskable 512 icon uses the same pixels as the normal one (content inside the safe zone), and favicon.svg carries a `<title>`.
- Why: Without clientsClaim no worker controls the first visit and offline play fails; updates still load only at the next start; Biome requires the title.
- Cost of change: low

## 2026-12-04 How to play has no heading

- Type: decision
- Phase: phase 05
- What: The "How to play" view has no heading, so the position sentence (20 px bold) is its first text.
- Why: The position sentence must be what the player reads first.
- Cost of change: low

## 2026-12-04 Save check limits from the tuning file

- Type: decision
- Phase: phase 05
- What: The save shape check takes the highest allowed level from `TUNING.levels.length` and the highest combo from `TUNING.comboMax`.
- Why: The check follows the tuning file instead of fixed numbers.
- Cost of change: low

## 2026-12-04 Board hidden by visibility during pause

- Type: decision
- Phase: phase 05
- What: While the pause view shows, `#board` gets `visibility: hidden`, and the tests treat a hidden `#board-canvas` as "board hidden".
- Why: The 96 % overlay alone does not hide the board completely.
- Cost of change: low

## 2026-12-04 Extra unit rows for pause and save

- Type: decision
- Phase: phase 05
- What: SAVE-01 and SAVE-03 each get a unit row (core pause logic, save round trip) beside their e2e rows, SAVE-03 has separate e2e rows for reload and discarded tab, and SAVE_04_StorageUnavailable covers blocked or full storage.
- Why: Fast feedback for implementers; reload and discard work differently (E10); blocked storage happens in normal use.
- Cost of change: low

## 2026-12-04 Icons from one SVG

- Type: decision
- Phase: phase 05
- What: `public/favicon.svg` is tab icon and source; the four PNGs are rendered once from it by a throwaway Playwright script that is not committed.
- Why: No icon generator package has to be downloaded or added as a dependency.
- Cost of change: low

## 2026-12-04 New screen callbacks appended

- Type: decision
- Phase: phase 05
- What: `showStart` and `mountHud` get `onHowToPlay` and `onPause` as new last parameters, passed as empty callbacks until the app wiring plan connects them; DOC_04 reuses the `tuningNumbers` helper of `src/docs.test.ts`.
- Why: Screens and wiring can be built in separate plans without copying helpers.
- Cost of change: low

## 2026-12-04 Phase 04 closed before its manual check

- Type: decision
- Phase: phase 04
- What: Phase 04 was merged although ROADMAP.md says it stops for a manual check; AV-01 to AV-04 wait with the other checks at the end of milestone 1.
- Why: The options say Chain phases: yes and Manual checks: at the end.
- Cost of change: low

## 2026-12-04 One mute button and audio unlock

- Type: decision
- Phase: phase 04
- What: One mute button instance moves between start screen (below "Play") and HUD (right end, HUD padding 2 px), its speaker icon shows an X via CSS on aria-pressed, and audio unlocks through one document click listener for buttons plus a canvas pointerup listener registered before the input's.
- Why: Only one "Mute" button is ever in the DOM, the 44 px button fits the 48 px HUD, and every first gesture unlocks sound.
- Cost of change: low

## 2026-12-04 Animations drawn over the state

- Type: decision
- Phase: phase 04
- What: The placement flight is drawn over the piece already in its slot, the mis-tap shake is a red outline and fill jiggling over the ring for 150 ms, and after the game stops main.ts draws while animations run, then one last frame without them.
- Why: The board stays unaware of animations and no half-finished effect remains on screen.
- Cost of change: low

## 2026-12-04 Sound plays only on a running context

- Type: decision
- Phase: phase 04
- What: Effects play only while the audio context is "running", music runs only while requested, unmuted, visible and running and restarts from bar 1, and a cleaner clear plays the clear sound at its combo pitch (base pitch on an empty ring).
- Why: Effects must not queue up on a suspended context and burst out on resume.
- Cost of change: low

## 2026-12-04 Glow sprites and timer glow

- Type: decision
- Phase: phase 04
- What: The board keeps one sprite cache rebuilt when layout size or pixel ratio changes; each sprite is drawn with a wide and a narrow shadowBlur, and the timer arc glow is three round-capped translucent strokes under the sharp arc with the "lighter" composite.
- Why: A bright glow built once per layout keeps every frame cheap.
- Cost of change: low

## 2026-12-04 Music loop and mix

- Type: decision
- Phase: phase 04
- What: The music is a four-bar A-minor loop (Am, F, C, G) in sixteenth steps on a bus gain of 0.3, scheduled every 25 ms with 100 ms lookahead; `start()` while playing restarts from bar 1 at the new tempo, and levels below 1 count as level 1.
- Why: Keeps the music under the effects and leaves pattern and mix as constants.
- Cost of change: low

## 2026-12-04 AV-05 end-to-end proof

- Type: decision
- Phase: phase 04
- What: AV_05_Silence runs in mobile-chromium only and fails if no master gain node appears within 3 s of the first tap, reading the gain once right after the mute click; AV_05_Remembered is tagged @webkit and checks button and settings key there, plus the gain in Chromium.
- Why: Playwright's WebKit on Windows has no Web Audio (E9), and the test must not pass vacuously on a host without an audio device.
- Cost of change: low

## 2026-12-04 Sound event mapping

- Type: decision
- Phase: phase 04
- What: A give-up has no sound of its own (life-lost carries it, the discard sound plays with the fly-off), the last life plays only the game over sound, and a cleaner on an empty ring plays the clear sound through its "cleaned" event.
- Why: One sound per event without doubling.
- Cost of change: low

## 2026-12-04 Mute button component

- Type: decision
- Phase: phase 04
- What: The mute button is one real button labelled "Mute" with aria-pressed for its state, shared by start screen and HUD.
- Why: One component, accessible and findable by the e2e tests.
- Cost of change: low

## 2026-12-04 Phase 04 has no unit rows

- Type: decision
- Phase: phase 04
- What: AV-01 to AV-04 are manual checks and the mute logic is covered by the AV-05 e2e rows; DOC-01 to DOC-03 keep their tests and there is no DOC-04 row yet.
- Why: The requirements set these levels; the in-game "How to play" comes in phase 05.
- Cost of change: low

## 2026-12-04 main.ts changed in sequence

- Type: decision
- Phase: phase 04
- What: The plans touching main.ts run one after another, and the music sequencer is a standalone module imported by the audio engine.
- Why: No wave edits the same file twice.
- Cost of change: low

## 2026-12-04 Phase 03 closed before its manual check

- Type: decision
- Phase: phase 03
- What: Phase 03 was merged although ROADMAP.md says it stops for a manual check; BONUS-04 and the report sign-off SIM-08 wait with the other checks at the end of milestone 1.
- Why: The options say Chain phases: yes and Manual checks: at the end.
- Cost of change: low

## 2026-12-04 Report figures for the simulation

- Type: decision
- Phase: phase 03
- What: The report's beginner first-clear median counts "never" as the latest game like SIM-04; skilled sections list placements min/q1/median/q3/max, beginner sections min/median/max plus the first-clear figures.
- Why: Report and check must show the same figure, and the spread is reported for the skilled bot only.
- Cost of change: low

## 2026-12-04 Position bag refill order

- Type: decision
- Phase: phase 03
- What: A refilled position bag lists positions 0..5 once, then again for each further copy, and a draw with no positive weight left takes the last entry.
- Why: A seed always gives the same pieces; the fallback cannot occur because a full ring always clears.
- Cost of change: low

## 2026-12-04 Colour refill at level change

- Type: decision
- Phase: phase 03
- What: endTurn requests a colour refill when the new level's colour count differs from that of the previous spawn's level, and the refill happens before the bonus roll, so a bonus spawn returns the refilled bag; newGame never forces one.
- Why: A level-up spawn that is a bonus piece must not lose the new colour.
- Cost of change: low

## 2026-12-04 Bot wait before each action

- Type: decision
- Phase: phase 03
- What: The simulated bot waits max(thinking time, rest of the input grace) before each action, capped at the remaining timer, so a re-think after a mis-tap adds no second grace.
- Why: Matches SPEC "Simulation" for a new piece without double-counting the grace.
- Cost of change: low

## 2026-12-04 Joker wedge star in background colour

- Type: decision
- Phase: phase 03
- What: The small star inside a white joker wedge is drawn in the background colour #0b0618.
- Why: It must show against the white wedge.
- Cost of change: low

## 2026-12-04 Generator tested directly on drawPiece

- Type: decision
- Phase: phase 03
- What: Generator rows test `drawPiece` in `src/core/draw.ts` directly with hand-built states and fixed seeds, statistical rows with a tolerance of at least four standard deviations.
- Why: Bags and rates cannot be reached cheaply through `step`, and the wide tolerance keeps the tests deterministic.
- Cost of change: low

## 2026-12-04 Two test rows per hard check

- Type: decision
- Phase: phase 03
- What: Each hard check has one row on the real suite (owned by the tuning plan) and one `_Limits` row on synthetic suites covering the edge rules (inclusive limits, ties, "never" counted as late).
- Why: The unit tests must fail exactly when a check fails.
- Cost of change: low

## 2026-12-04 Bots measured only through the checks

- Type: decision
- Phase: phase 03
- What: The bots get no test rows of their own; the SIM checks measure them.
- Why: No requirement names their behaviour separately.
- Cost of change: low

## 2026-12-04 Simulation module layout

- Type: decision
- Phase: phase 03
- What: `evaluateChecks` moves to `sim/checks.ts` with its tests in `sim/checks.test.ts`, the SIM-07 report test stays in `sim/sim.test.ts`, `sim/report.ts` gains `quartiles`, and `DIALS`, `DEFAULT_DIAL` and the config names "beginner" and "skilled" live in `sim/types.ts`.
- Why: Keeps checks, report and shared constants each in one place.
- Cost of change: low

## 2026-12-04 Tuning values carried into SPEC and README

- Type: decision
- Phase: phase 03
- What: The tuning plan updates changed numbers in the README rules and reports every changed value, which the main session carries into SPEC.md "Game rules in numbers".
- Why: DOC_02 checks the README rules, and subagents do not write planning documents.
- Cost of change: low

## 2026-12-04 In-game How to play stays in phase 05

- Type: decision
- Phase: phase 03
- What: Phase 03 adds no DOC-04 row; DOC-01 to DOC-03 keep their existing tests.
- Why: The in-game "How to play" arrives in phase 05, as planned in phase 02.
- Cost of change: low

## 2026-12-04 Phase 02 closed before its manual check

- Type: decision
- Phase: phase 02
- What: Phase 02 was closed and merged before its manual check PLAY-02, which waits in "Open manual checks" of STATUS.md.
- Why: The options say "Chain phases: yes" and "Manual checks: at the end", so the milestone collects the manual checks for its end.
- Cost of change: low

## 2026-12-04 Board and HUD around the start screen

- Type: decision
- Phase: phase 02
- What: The HUD is built when a game starts and emptied on the start screen; the board stays blank until the first "Play", and after "Menu" the last game stays drawn behind the start overlay.
- Why: Keeps the score from sitting hidden under the start screen with the least code.
- Cost of change: low

## 2026-12-04 Flat timer arc just outside the centre disc

- Type: decision
- Phase: phase 02
- What: The timer arc is drawn just outside the centre disc in #22e6ff (#ff3d6e below 1 s), starting at 12 o'clock with its start moving clockwise as time runs out.
- Why: Follows UI-SPEC.md without the glow that phase 04 adds.
- Cost of change: low

## 2026-12-04 MOVE_01 checks colours against the current level

- Type: decision
- Phase: phase 02
- What: The MOVE_01 test helper checks spawned colours against the state's level instead of level 1; the check itself is unchanged.
- Why: Levels now rise after placement 25, and MOVE-01 asks for the current level's colours.
- Cost of change: low

## 2026-12-04 Phase 01 core tests start past the input grace

- Type: decision
- Phase: phase 02
- What: The phase 01 tests MOVE_01, MOVE_02_FreeSlot, MOVE_02_TakenSlot and MOVE_09 now tap after the 100 ms input grace instead of at spawn age 0; what they check is unchanged.
- Why: MOVE-08 makes the core ignore taps inside the grace, so the old setup contradicted a requirement.
- Cost of change: low

## 2026-12-04 Simulation waits out the input grace before each bot move

- Type: decision
- Phase: phase 02
- What: `sim/play.ts` ticks max(thinking time, grace) before every bot action and counts the events of that tick, until phase 03 brings real thinking times.
- Why: Without it the grace would ignore every bot input and a simulated game would never end.
- Cost of change: low

## 2026-12-04 Lives and discards shown as icons, numbers hidden

- Type: decision
- Phase: phase 02
- What: The HUD shows lives and discards only as hearts and slots; their numbers stay in the page, visually hidden, for the tests and screen readers, and the game over screen shows a best of 0 as "—" like the start screen.
- Why: UI-SPEC.md shows only icons, and the e2e tests read the bare numbers.
- Cost of change: low

## 2026-12-03 No DOC-04 test row in phase 02

- Type: decision
- Phase: phase 02
- What: DOC-04 gets no test row in phase 02, because the game shows no rule numbers until the in-game "How to play" of phase 05.
- Why: Follows the phase 01 decision; there is nothing in the game yet to compare with the tuning file.
- Cost of change: low

## 2026-12-03 HUD test ids hold bare numbers, one screen in the DOM

- Type: decision
- Phase: phase 02
- What: Each data-testid element holds only the bare number and only the visible screen is in the DOM, so `best` serves start and game over screens; `combo` exists only from combo 2 on.
- Why: Simplest way for e2e tests to read values without duplicate ids.
- Cost of change: low

## 2026-12-03 Core details at game over, full stock and timeout by mis-tap

- Type: decision
- Phase: phase 02
- What: At game over `current` keeps the last piece and `timerMs` is null, no `discardReturned` event is sent at a full stock, and a mis-tap that empties the timer handles the timeout in the same step (details in phases/02/PLAN.md (tag `wcc-milestone-1`) "Interfaces").
- Why: Keeps the step function total and the event list free of no-op events.
- Cost of change: low

## 2026-12-03 Move handling split into turn and score modules

- Type: decision
- Phase: phase 02
- What: The core's move handling lives in the new modules `src/core/turn.ts` and `src/core/score.ts`; the `index.ts` interface stays unchanged apart from the `isSingleColour` export ARCHITECTURE.md already lists.
- Why: Keeps the files small without changing what the app and the simulation use.
- Cost of change: low

## 2026-12-03 Simulation report regenerated in phase 02, zero thinking time

- Type: decision
- Phase: phase 02
- What: Phase 02 regenerates `sim/report.md` because the rules change the simulated games, and bot thinking times stay zero until phase 03.
- Why: The committed report must match the rules; timing belongs to the bots of phase 03.
- Cost of change: low

## 2026-12-03 One MOVE-11 e2e test for touch and mouse

- Type: decision
- Phase: phase 02
- What: MOVE-11 is one e2e test tagged `@desktop`, so it runs with touch in mobile-chromium and with the mouse in desktop-chromium.
- Why: One test proves both input kinds without duplicating the flow.
- Cost of change: low

## 2026-12-03 Upgrade to wcc 0.37.1

- Type: approval
- Phase: upgrade
- What: project files brought from wcc 0.36.0 to 0.37.1: the rule on technical choices in "Lists for the user" of the project CLAUDE.md now follows `.project/OPTIONS.md`, and the version line is set.
- Why: the skills of the installed version search for these keys and rules
- Cost of change: low

## 2026-12-03 Taps count only on the rings

- Type: change
- Phase: feedback
- What: A tap hits a ring only inside its circle or within 10 CSS px of its edge (nearer ring where two overlap), taps elsewhere are ignored without penalty, and movements under 30 CSS px are taps, longer ones swipes in any direction.
- Why: The user found that taps far beside the rings placed pieces and wants only taps on the rings to count.
- Cost of change: low
- Replaces: 2026-12-03 Tap sector and gesture threshold

## 2026-12-03 Redraw on change until the timer exists

- Type: decision
- Phase: phase 01
- What: `main.ts` redraws only when the state or the layout changes; the `requestAnimationFrame` loop arrives in phase 02 with the timer.
- Why: Phase 01 has no `tick` behaviour, so a frame loop would only redraw the same picture.
- Cost of change: low

## 2026-12-03 Sim report formatted for Biome

- Type: decision
- Phase: phase 01
- What: `renderReport` pads its Markdown tables as Biome formats them, so the committed `sim/report.md` passes the linter.
- Why: Keeps the report under lint without excluding it.
- Cost of change: low

## 2026-12-03 Seeding of the sfc32 generator

- Type: decision
- Phase: phase 01
- What: `createRng` seeds sfc32 with three fixed constants plus the uint32 seed and discards the first 15 outputs.
- Why: The usual sfc32 warm-up gives well-mixed sequences from small seeds such as 1 to 200.
- Cost of change: low

## 2026-12-03 Layout carries the board size and HUD constants

- Type: decision
- Phase: phase 01
- What: `Layout` gets `size`, and `computeLayout` takes the area below the 48 px HUD with board side `min(width, height - 96)`.
- Why: Renderer and tests need the board side, and UI-SPEC reserves the HUD strip and margin.
- Cost of change: low

## 2026-12-03 Simulation results count clears and the placement limit

- Type: decision
- Phase: phase 01
- What: `GameResult` gets `ringsCleared` and `hitLimit`, and `sim/report.ts` gets `writeReport(path, tuning?)` used by the CLI and the unit test.
- Why: The phase 01 report shows clears and limit hits, and the test must not overwrite the committed report.
- Cost of change: low

## 2026-12-03 Phase 01 rules without score and penalties

- Type: decision
- Phase: phase 01
- What: `step` reports `points` 0, a taken slot emits `mistap` with `penaltyMs` 0, and `swipe`, `tick`, `pause` and `resume` leave the state unchanged until phase 02.
- Why: Scoring, timer and penalties arrive in phase 02; the event shapes stay as ARCHITECTURE.md defines them.
- Cost of change: low

## 2026-12-03 Taken slot gets its own MOVE-02 test

- Type: decision
- Phase: phase 01
- What: A tap on a taken slot leaving rings and piece unchanged gets a second MOVE-02 test row.
- Why: Players hit this case all the time, and the check stays valid when phase 02 adds the penalty.
- Cost of change: low

## 2026-12-03 Scaffold tests replaced

- Type: decision
- Phase: phase 01
- What: `e2e/smoke.spec.ts` and `src/core/index.test.ts` are deleted; the UI-05 layout test replaces the smoke test.
- Why: The smoke test is superseded and the unit test only checked the removed `GAME_NAME`.
- Cost of change: low

## 2026-12-03 Documentation tests under src

- Type: decision
- Phase: phase 01
- What: The DOC tests live in `src/docs.test.ts`.
- Why: Vitest only collects tests under `src/` and `sim/`.
- Cost of change: low

## 2026-12-03 Spec approved

- Type: approval
- Phase: spec
- What: The user approved REQUIREMENTS, SPEC, ARCHITECTURE, UI-SPEC and ROADMAP with their test levels, including the high-consequence decisions public URL and base path, save format in localStorage and web app with later Capacitor packaging.
- Why: Approval of the spec summary.
- Cost of change: low

## 2026-12-03 Stack: TypeScript, Vite, Canvas 2D, Web Audio

- Type: decision
- Phase: spec
- What: Node 26 LTS, TypeScript 7.0.2, Vite 8.4.1, vite-plugin-pwa 2.0.0, plain Canvas 2D with pre-rendered glow, Web Audio with procedural synthesis, own sfc32 RNG, simulation via Node type stripping, Vitest 5.1.2, Playwright 1.65.2, Biome 2.6.10; rejected PixiJS (dependency and GPU filters for a tiny scene), Tone.js and audio files (not needed, files need precaching), ESLint with typescript-eslint (does not support TypeScript 7), tsx (Node runs TS natively). Sources: research/stack.md; checked together in E2 and E3.
- Why: Fits a small static game, one language for game and simulation, few dependencies the user can maintain, mature test tooling.
- Cost of change: medium

## 2026-12-03 Public URL and base path

- Type: decision
- Phase: spec
- What: The game is published at https://webcodingcat.github.io/neon-pounce/ with the build base path `/neon-pounce/`, configurable through `BASE_PATH`.
- Why: GitHub Pages project site of the public repository; a configurable base keeps Capacitor packaging open.
- Cost of change: high

## 2026-12-03 Save format in localStorage

- Type: decision
- Phase: spec
- What: Three localStorage keys `neon-pounce:save` (the full GameState), `neon-pounce:best` and `neon-pounce:settings`, each JSON with `format: 1`; unknown or broken values are dropped, no migrations in milestone 1, a new best-score format must read the old one (ARCHITECTURE.md "Save format").
- Why: Small data, synchronous writes on every move and on `visibilitychange`; dropping a running game on a format change is acceptable, losing the best score is not.
- Cost of change: high

## 2026-12-03 Core as a pure step function

- Type: decision
- Phase: spec
- What: The rules core is `newGame(seed)` and `step(state, input)` over plain-JSON state with inputs tap, swipe, tick, pause, resume and a list of events (ARCHITECTURE.md); it never reads a clock or Math.random.
- Why: The same code serves browser, saving and simulation, deterministic per seed.
- Cost of change: medium

## 2026-12-03 Packaging route is Capacitor

- Type: decision
- Phase: spec
- What: Later store apps wrap the built site with Capacitor, not a Trusted Web Activity.
- Why: A TWA needs `/.well-known/assetlinks.json` at the origin root, which a GitHub Pages project path cannot serve without a custom domain (research/stack.md section 10).
- Cost of change: low

## 2026-12-03 Level rises by placements

- Type: decision
- Phase: spec
- What: The level rises with the number of placements by the table in SPEC.md; "level" in the score formulas of IDEA.md means the level multiplier (×1 to ×3.75).
- Why: Placements are what goals 1 and 2 count, so the level table can be tuned directly against them; the multiplier is the only per-level score factor IDEA.md names.
- Cost of change: low

## 2026-12-03 Position and colour generator

- Type: decision
- Phase: spec
- What: Positions come from a bag with each position twice, weighted `1 + 0.5 × free rings`, with blocked positions excluded during the first 30 placements; colours from a bag with each level colour twice (SPEC.md).
- Why: The bag limits streaks of luck, the weighting makes blockades mostly the player's doing, the exclusion makes the start forgiving.
- Cost of change: low

## 2026-12-03 Play sessions in the local network, install at release

- Type: decision
- Phase: spec
- What: Phase play sessions use the dev server in the local network (`npm run dev:phone`, plain HTTP); home-screen install and offline on the phone are checked at the release on the published URL, offline in the browser by an e2e test.
- Why: Install and service workers need HTTPS, and nothing is published before the milestone is done.
- Cost of change: low

## 2026-12-03 How e2e tests observe the game

- Type: decision
- Phase: spec
- What: E2e tests read the HUD through `data-testid` attributes and the board through the `neon-pounce:save` key, fix randomness by overriding `crypto.getRandomValues` and time through Playwright's clock in the test's init script; the product gets no seed parameter or test hook (E3).
- Why: The canvas exposes nothing, and the project rules forbid debugging ways into the product.
- Cost of change: low

## 2026-12-03 UI look assumed

- Type: assumption
- Phase: spec
- What: Colours, palette, symbols, layout and animations of UI-SPEC.md, including the position sentence "Each piece keeps its spot — you only choose the ring.", are chosen without a reference from the user.
- Why: IDEA.md names only "neon glow" and "synthwave"; the play sessions correct the look.
- Cost of change: low

## 2026-12-03 E2e tests run in CI

- Type: decision
- Phase: spec
- What: CI on GitHub Actions runs lint, type check, unit tests with simulation checks, build and the e2e tests in Chromium and WebKit.
- Why: The e2e tests need only a browser, so the hosted runner can run them.
- Cost of change: low

## 2026-12-03 Pause button hides the board

- Type: decision
- Phase: idea
- What: The game has a pause button; pausing hides the board and stops the timer, and going to the background pauses the same way (the latter is an assumption).
- Why: The user asked for a pause; hiding the board keeps a pause from giving time to think.
- Cost of change: low

## 2026-12-03 Rules fixed, numbers tunable

- Type: decision
- Phase: idea
- What: The rules in IDEA.md are fixed; all numbers are starting values that may be tuned until the goals are met.
- Why: The user chose this; the balance goals cannot be guaranteed by untested values.
- Cost of change: low

## 2026-12-03 Platform is a web app

- Type: decision
- Phase: idea
- What: Neon Pounce is a web app in the phone browser, offline-capable and installable; store apps come later as a packaged web app (packaging is an assumption).
- Why: The user chose the web app; packaging reuses it instead of a second native code base.
- Cost of change: high

## 2026-12-03 Public GitHub repository under MIT, GitHub Pages

- Type: assumption
- Phase: idea
- What: The code is public on GitHub (user's choice) under the MIT licence and is deployed as a static site on GitHub Pages (both assumed, confirmed by the user).
- Why: MIT is the simplest permissive licence; Pages needs no server and sits next to the repository.
- Cost of change: medium

## 2026-12-03 High score only on the device

- Type: assumption
- Phase: idea
- What: The high score is stored only in the browser of the device and is lost when browser data is cleared.
- Why: No account and no server are allowed.
- Cost of change: medium

## 2026-12-03 Supported devices

- Type: assumption
- Phase: idea
- What: Current Chrome on Android and Safari on iOS are supported; desktop browsers are playable with the mouse but not optimised.
- Why: The game is made for phones in portrait format.
- Cost of change: low

## 2026-12-03 Sound is made for the project

- Type: assumption
- Phase: idea
- What: Synthwave music and effects are generated or made for the project, with a mute switch; no licensed third-party tracks.
- Why: The repository is public under MIT, so all assets must be free to publish.
- Cost of change: low

## 2026-12-03 Non-goals and later options

- Type: assumption
- Phase: idea
- What: No ads, purchases or multiplayer; colour-blind mode, vibration, further languages, more offline content and an online leaderboard are "possible later", not part of the first version.
- Why: It stays a small game; the user picked only polish and store apps as target vision.
- Cost of change: low

## 2026-12-03 Game texts in English only

- Type: decision
- Phase: idea
- What: All texts in the game are English.
- Why: The user chose it; it matches "Think fast!" and "Again".
- Cost of change: low

## 2026-12-03 Problem statement

- Type: assumption
- Phase: idea
- What: There is no tool-like problem; the motive is a short-session phone game driven by decisions under time pressure, not reflexes.
- Why: The idea names no problem, only the game.
- Cost of change: low

## 2026-12-03 Running game survives a reload

- Type: decision
- Phase: idea
- What: The state of a running game is saved continuously; after a reload or a discarded background tab the game resumes paused.
- Why: The user chose it; phone browsers often discard background tabs and games last 150 to 300 moves.
- Cost of change: medium

## 2026-12-03 Bots use assumed parameters

- Type: decision
- Phase: idea
- What: Thinking time and error rate of the simulation bots are assumed values fixed in the spec, not calibrated against the user's real games; no local game log is built for it.
- Why: The user chose it over a local log and export.
- Cost of change: low

## 2026-12-03 No minimum device, mouse counts as touch

- Type: assumption
- Phase: idea
- What: There is no stated minimum device (the user's phone is the reference, effects must be reducible later); mouse click and drag count as tap and swipe on a desktop.
- Why: Recommendations of the gap check, taken without asking because they do not change the scope.
- Cost of change: low

## 2026-12-03 Simulation is permanent with automatic checks

- Type: decision
- Phase: idea
- What: The bot simulation stays in the repository as a command with automatic checks of the goals; numbers are tuned by hand, no parameter search. Details: decisions/simulation-role.md.
- Why: Decided by the user in a clarification session; polish and balance changes must not break the goals unnoticed.
- Cost of change: low

## 2026-12-03 Bonus segments have no position

- Type: decision
- Phase: idea
- What: Joker and cleaner have no position and appear as symbols; the joker fills a free slot of the tapped ring by a fixed rule. Details: decisions/joker-landing.md.
- Why: Decided by the user in a clarification session; one short exception keeps "the position is fixed" true for all normal segments.
- Cost of change: medium

## 2026-12-03 Soft goals: three hard checks, report, test person

- Type: decision
- Phase: idea
- What: Goals 3, 4 (sorting dial) and 5 get hard yes/no checks in the simulation, discard stock and spread are reported and signed off by the user, goal 6 needs a test with a test person; all are conditions for "first version done". Details: decisions/soft-goals.md.
- Why: Decided by the user in a clarification session; hard checks only where the measurement is robust.
- Cost of change: low

## 2026-12-03 Repository under the organisation webcodingcat

- Type: decision
- Phase: prepare
- What: The public repository is https://github.com/webcodingcat/neon-pounce instead of SaijSaij/neon-pounce, so the game is published at https://webcodingcat.github.io/neon-pounce/; the base path `/neon-pounce/` stays.
- Why: Decided by the user during /wcc:prepare; the name SaijSaij/neon-pounce was taken by an older, unrelated copy.
- Cost of change: high
