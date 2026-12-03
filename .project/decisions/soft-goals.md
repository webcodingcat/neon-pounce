# Decision: how binding goals 3 to 6 are

Date: 2026-12-03
Status: decided by the user in a clarification session of the idea interview.

## Question

How binding are goals 3 to 6 of IDEA.md for "first version done": are they
measured and judged by the user, or does the simulation have to pass fixed
thresholds for them?

## Decision

Variant C, a mixed form: three hard yes/no checks where the measurement is
robust, reported numbers judged by the user for the rest, and a manual test
with a test person for goal 6. All of them are conditions for "first version
done".

Hard checks, run by the simulation next to the checks for goals 1 and 2:

1. Goal 3 (first ring early, not guaranteed): the beginner bot clears its
   first ring early in most games, but not in every game. The limits are
   deliberately wide.
2. Goal 4a (single-colour pays off neither never nor always): the skilled
   bot gets one dial, the sorting inclination, from 0 (always places where
   there is room) to 1 (builds single-colour rings only). Everything else
   stays the same (thinking time, error rate, seeds). The simulation plays
   about five settings of the dial; the best median score must lie at a
   setting between the two ends, measured over whole games.
3. Goal 5 (a single stroke of luck never decides a game): on the same seed
   the skilled bot beats the beginner bot in the large majority of seeds.

Reported only, judged by the user:

- Goal 4b: the discard stock, as the share of moves with an empty and with a
  full stock, per setting of the sorting dial.
- Goal 5, second view: the spread of the game length of the skilled bot
  across seeds.

The user signs the report off; that sign-off is part of the success
criterion.

By hand:

- Goal 6: a test person who has not seen the game reads the one sentence
  and plays. This test is a condition for "first version done", not a
  recommendation.

## Reasons

- The simulation is a permanent part of the repository with an automatic
  check (see `simulation-role.md`). Guard rails therefore also protect the
  later polish and balance work, not only the first version.
- The three hard checks are yes/no statements or use wide limits. They catch
  a clearly broken game without thresholds that would have to be guessed
  before a single game was played.
- The sorting dial makes goal 4a measurable at low cost: the styles differ
  in one parameter of the same bot, so the comparison measures the rules
  rather than how carefully separate bots were built. "The optimum is not at
  an end" needs no invented number. The same runs deliver the discard stock
  per style for goal 4b.
- The discard stock and the spread of the game length depend strongly on the
  bot's style and have no natural limit; a judgement by the user is more
  honest there than a threshold.
- Goal 6 cannot be simulated. The test costs a few minutes; without it the
  goal would not be checked at all.

## Accepted drawbacks

- Three more checks to define and maintain; a deliberate change to a number
  that breaks one needs re-tuning before the check passes.
- The checks measure bots with assumed parameters, not real players. They
  show that the rules carry both styles, not how the game feels.
- The result of the goal 4a check depends on what the pure sorting bot does
  when nothing fits. A bot that stubbornly discards and loses lives would
  make sorting look worse than it is.
- Goal 4a holds over a whole game only: with two colours sorting pays off
  almost always, with six almost never. That the optimum moves with the
  level is intended.
- The first version needs a test person.

## Rejected alternatives

- A, the simulation reports numbers for goals 3 to 5 and the user judges,
  only goals 1 and 2 are hard: least work and no fitting of the game to
  uncalibrated bots, but "good enough" is pure judgement and a later change
  to a number can tip a soft goal unnoticed. It was the recommendation
  before the simulation was decided to be permanent and before the sorting
  dial made goal 4a a yes/no statement.
- B, thresholds for all soft goals: "done" would be unambiguous, but every
  goal needs a definition that can be disputed, the thresholds would be
  guessed, the discard stock and the spread have no robust limit, a phase
  could get stuck on an arbitrary number, and goal 6 stays manual anyway.
- Separate hand-built bots per play style instead of one dial: a failed
  comparison would not tell whether the game or one of the bots is at fault.

## Open for the SPEC

- The exact limits for goal 3 (what counts as early, and in which share of
  games the first ring may come later) and the share of seeds for goal 5.
  Example values mentioned in the session, not decided: median at most 12
  placements and 5 to 25 % of games later than 20; skilled beats beginner
  in at least 90 % of seeds.
- The settings of the sorting dial and the fallback rule of the bot at the
  ends of the dial.
- The fixed list of reported numbers and the form of the user's sign-off.
- The procedure and pass condition of the test with the test person for
  goal 6 (for example: no mis-taps "in the direction of the segment" in the
  first moves).
