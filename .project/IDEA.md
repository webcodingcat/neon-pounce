# IDEA: Neon Pounce

## Idea

A fast sorting puzzle for the phone in a neon-glow look with synthwave sound.
A segment with a fixed position and a random colour lights up in the centre.
Under time pressure the player taps it into one of six rings, to fill rings
and clear them, ideally in a single colour. Slogan: "Think fast!" It means
deciding quickly; speed itself is never rewarded.

## Project type

Game

## Problem

Assumption: there is no tool-like problem. The user wants a short-session
phone game whose tension comes from decisions under time pressure, not from
reflexes, and that runs without account, server or tracking.

## Goals

1. Skilled players reach a median of 150 to 300 moves per game (only
   placements count).
2. Beginners reach at least level 7 in the median of their games.
3. The first ring succeeds early without being guaranteed.
4. No play style dominates: single-colour pays off neither never nor always;
   the discard stock is neither always empty nor always full.
5. A single stroke of luck never decides a game.
6. New players understand from one sentence that the position is fixed.

## Scope of the first version

The whole game as described below, playable on a phone through a URL.

**Board**

- Six outer rings around the centre, each with six slots (60° wedges) at
  fixed clock positions (1, 3, 5, 7, 9, 11 o'clock).
- The rings sit at 2, 4, 6, 8, 10 and 12 o'clock, offset by 30° from the slot
  positions. A segment therefore never points at a ring; its position is read
  as a slot inside a ring, not as a direction.
- The centre is not a slot: the current segment appears there, with the timer
  arc around it.

**One move (core loop)**

1. A segment with position and colour appears in the centre; the timer runs
   (the first segment of a game has none).
2. The player taps a ring. If the slot at that position is free, the segment
   flies in. The position never changes; only the ring is chosen.
3. If the slot is taken (mis-tap), the segment stays and the timer loses
   penalty time, rising per mis-tap on the same segment (0.5 / 1 / 2 / 4 s).
4. A swipe discards the segment instead (limited stock).
5. If the timer runs out, the segment is lost and so is one life.
6. A full ring clears at once (points, single-colour bonus, combo).
7. After placement, discard or timeout the next segment appears immediately.
   Taps within the first 100 ms do not count.
8. At 0 lives: game over with score, high score, level, single-colour rings
   and longest combo; "Again" restarts at once.

**Rules**

- 3 lives, never restored.
- Discards: start with 3, at most 5. A single-colour ring gives ×3 and one
  discard back. With 0 discards a swipe gives the segment up and costs a life.
- Blockade: the position is taken in all six rings. The game never warns.
- Combo: consecutive moves that clear a ring (at most ×6). Discards and
  mis-taps do not break it, so a combo can be "bought" with discards.
- 12 levels within a game: shorter timer (4.5 s → 2.0 s), more colours
  (2 → 6), higher multiplier (×1 → ×3.75); endless play afterwards.
- Position generator: a mix of bag and weighting, not pure chance. Blockades
  shall happen, but mostly through the player's own decisions. The start is
  more forgiving.
- Bonus segments have no position and appear as symbols of their own, not
  as wedges. The joker always lands: it fills a free slot of the tapped ring
  and counts as any colour. The cleaner clears the tapped ring.
- Score: placement 10 × level; cleared ring additionally
  100 × level × single-colour (×3) × combo. Local high score.

The rules are fixed. The numbers are starting values and may be tuned until
the goals are met.

**The three trade-offs that carry the game**

1. Safe or sorted: place where there is room, or build towards a
   single-colour ring?
2. Sacrifice sorting or discard: place a non-matching segment or spend a
   discard?
3. Combo or safety: keep several nearly full rings ready although that raises
   the blockade risk?

Good sorting fills the discard stock, which cushions blockades. More colours
make single-colour rarer, the stock shrinks and blockades get more dangerous.

**Around the game**

- Neon-glow look, synthwave music and sound effects, with a mute switch. A
  calm music loop in the menu; the game music gets more intense with the
  level.
- Three colour palettes to choose from on the start screen (from
  milestone 2 in its "Settings" view), Arcade by
  default, so every player finds one whose six colours they tell apart.
- The pause menu can end a game and return to the main menu.
- Pause: when the player presses pause, the board is hidden and the timer
  stops, so a pause gives no time to think. Assumption: the game pauses the
  same way when the app goes to the background.
- A running game survives a reload or a discarded background tab: its state
  is saved continuously and the game resumes paused.
- The bot simulation is a permanent part of the repository: a command plays
  bots against the rules and reports the numbers, and the checks named in
  the success criterion run automatically. The numbers are tuned by hand.
- A short "How to play" inside the game, in English, like all game texts:
  short pages with pictures in the game look, jokers and cleaners included.
- Works offline once loaded and can be added to the home screen.

## Target vision (final scope)

The architecture is designed for this target vision; only the first version
is built for now.

- It stays a small game: after the first version only polish and balance
  (milestone 2: a faster start, a settings view with separate music and
  effect switches, reducible effects, vibration and bigger effects).
- Later additionally as packaged apps in the Play Store and/or App Store.

## Non-goals

- No account, no server, no tracking.
- Speed is never rewarded: no points or bonuses for fast placement.
- No landscape or desktop layout; no input other than tap and swipe (on a
  desktop, mouse click and drag count as tap and swipe).
- Assumption: no ads, no purchases, no multiplayer.

## Possible later (neither goal nor ruled out)

- More offline content: further modes, daily challenge with a fixed seed,
  achievements, statistics, colour themes beyond the three palettes.
- Online leaderboard or score sharing (would need a server).
- German or further languages for the game texts.
- Assumption: colour-blind mode (symbols in addition to colours).

## Constraints

- Web app in the phone browser, portrait format, input only by tap and swipe.
- Exactly six colours.
- Assumption: current Chrome on Android and Safari on iOS are supported; on
  a desktop browser it is playable with the mouse but not optimised.
- Assumption: the high score lives only on the device and is lost when the
  browser data is cleared.
- Assumption: there is no stated minimum device; the user's own phone is the
  reference, and effects must be reducible later.
- Assumption: music and sounds are made for the project or generated; no
  licensed third-party tracks.

## Repository and publication

- Repository: public on GitHub under MIT (licence is an assumption).
- Publication: deployment as a static site, playable through a URL
  (assumption: GitHub Pages from the repository).

## Documentation

- End users: players learn controls and rules from the short "How to play"
  inside the game; the README repeats the rules briefly, because the
  repository is public.
- Developers: only the user works on the code. A README with setup, tests,
  build and a short overview is enough; outside contributions are possible
  but not a goal.

## Success criterion

The first version is done when all of these hold:

1. The user plays a complete game with sound on their own phone through the
   published URL, up to game over and "Again", and it also works offline.
2. The automatic simulation passes its checks. The bots use assumed
   parameters (thinking time, error rate) fixed in the spec; they are not
   calibrated against real games.
   - Goal 1: a median of 150 to 300 placements per game for the skilled bot.
   - Goal 2: at least level 7 in the median for the beginner bot.
   - Goal 3: the beginner bot clears its first ring early in most games, but
     not in every game.
   - Goal 4: the skilled bot has one dial, the sorting inclination, from
     "always places where there is room" to "builds single-colour rings
     only". The best median score lies at a setting between the two ends.
   - Goal 5: on the same seed the skilled bot beats the beginner bot in the
     large majority of seeds.
3. The user signs off the simulation report on what has no robust limit: the
   share of moves with an empty and with a full discard stock per dial
   setting (goal 4), and the spread of the game length across seeds (goal 5).
4. Goal 6: a test person who has not seen the game reads the one sentence
   and plays without reading the position as a direction.

## In clarification

None. Results: `decisions/simulation-role.md`, `decisions/joker-landing.md`,
`decisions/soft-goals.md`.

## Open for the SPEC

- How a level is reached (by placements, cleared rings or score) and the
  values of each level.
- How often joker and cleaner appear, how a cleaner-cleared ring and a
  joker in a single-colour ring are scored, which free slot the joker fills
  (a simple, fixed rule the player can learn) and what the symbols look like.
- Details of the position generator (bag and weighting, forgiving start).
- How the skilled and the beginner bot play, the settings of the sorting
  dial and the bot's fallback at its ends.
- The exact limits of the checks for goals 3 and 5, the list of reported
  numbers, the form of the sign-off and the procedure of the test with the
  test person.
- Tech stack, hosting details, how sound is produced.
- How the packaged store apps would be built from the web app.
