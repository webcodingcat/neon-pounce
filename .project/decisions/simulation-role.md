# Decision: role of the bot simulation

Date: 2026-12-03
Status: decided by the user in a clarification session of the idea interview.

## Question

What role does the bot simulation have in Neon Pounce: a one-off measuring
tool, a permanent part of the repository with an automatic check of the
numeric goals, or additionally an automatic parameter search?

## Decision

Variant B: the simulation is a permanent part of the repository.

- A command runs the bot players against the headless game rules and reports
  the numbers.
- The two numeric goals run as an automatic check (tests or CI): a median of
  150 to 300 placements per game for the skilled bot, and at least level 4
  for the beginner bot (raised to level 7 in milestone 2, see DECISIONS.md
  "Beginners reach level 7").
- The numbers of the game are tuned by hand, using the same command.

## Reasons

- The success criterion already requires a simulation that shows the two
  numeric goals, so the expensive part (headless rules with a seeded
  generator and an injected clock, the two bots) is built in every variant.
  The extra work for a permanent command and a check is small.
- After the first version only polish and balance are planned. Those are
  exactly the changes that can break the goals unnoticed; a permanent check
  guards against that.
- With fixed seeds the check gives the same result on every run and does not
  fail by chance.
- A script that does not run regularly tends to stop working after a few
  changes to the game; a checked command stays usable as the tuning tool.

## Accepted drawbacks

- A deliberate change to a number that breaks a goal needs re-tuning before
  the check passes again.
- The check measures bots with assumed parameters (thinking time, error
  rate), not real players. It does not show that the game is fun; the
  user's own play on the phone remains the other half of the success
  criterion.

## Rejected alternatives

- A, one-off measuring tool run by hand: smallest scope, but the success
  criterion would be a one-time claim that nothing re-checks, later balance
  changes would be unguarded, and the script would likely rot.
- C, as B plus an automatic parameter search: removes most manual trial and
  error, but the search would optimise against bots whose parameters are
  only assumed, four of the six goals are soft and would first need a
  scoring formula, and it is a clearly larger scope that delays the first
  version. It can be added later on top of B without rework, because a
  search would only call B's command repeatedly.

## Proposed for the SPEC (not decided here)

Mentioned in the session as a proposal; the user chose the variant and did
not comment on these details.

- Only goals 1 and 2 are a hard check. The softer goals (no dominant play
  style, luck, discard stock, early first ring) are reported as numbers by
  the command without failing the check; how they are measured stays open
  for the SPEC, as listed in IDEA.md.
- The check runs with fixed seeds and a fixed number of games.
