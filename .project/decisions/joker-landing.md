# Decision: how the joker lands

Date: 2026-12-03
Status: decided by the user in a clarification session of the idea interview

## Question

Normal segments have a fixed position; a taken slot is a mis-tap and a
position taken in all six rings is a blockade. The joker "always lands".
How does that fit together, and does the cleaner have a position?

## Decision

1. **The joker has no position.** It appears in the centre as a symbol of its
   own, not as a wedge. Every tap on a ring lands it: it fills a free slot of
   the tapped ring. It can never be blocked and never causes a mis-tap. It
   counts as any colour (unchanged).
2. **The cleaner has no position either.** It appears as a symbol of its own
   and clears the tapped ring.
3. The shared rule is: **bonus segments have no position.**

## Left to the SPEC

- Which free slot the joker fills when the tapped ring has more than one. It
  must be a simple, fixed and always identical rule the player can learn
  (example discussed: the first free slot clockwise from the top), not a
  random or "smart" choice.
- What the two symbols look like.
- Unchanged from IDEA.md: how often joker and cleaner appear and how a
  cleaner-cleared ring and a joker in a single-colour ring are scored.

## Reasons

- A ring always has at least one free slot, because a full ring clears at
  once. So "always lands" holds for every ring without an extra rule.
- The exception fits in one sentence ("the joker has no position"), and
  "the position is fixed" stays true without restriction for all normal
  segments (goal 6).
- A symbol instead of a wedge marks the joker as a special piece at a glance,
  which matters under time pressure.
- The joker is rare and mostly closes a nearly full ring or saves a colour.
  A ring with one gap leaves no choice of slot, so the missing control costs
  little.
- One rule for both bonus segments is easier to explain than two.

## Accepted cost

The player does not control which slot the joker fills in a ring with several
gaps; it may fill a gap they wanted to keep open for a scarce position. A
fixed fill rule keeps this predictable.

## Rejected alternatives

- **B: joker with a position that slides to the next free slot when taken.**
  Gives control over the slot, but needs two rules (position and sliding
  direction), makes the explanation longer, and a wedge that lands on a taken
  slot contradicts what the game teaches elsewhere (taken slot = mis-tap),
  which endangers goal 6. As a rescue from a blockade it is no stronger than
  the chosen variant.
- **C: the player taps the slot directly.** Full control, but the slots are
  small on a phone and it breaks the rule that only the ring is chosen.
- **D: joker with a strict position (colour joker only).** It could be
  blocked and cause mis-taps, which contradicts "always lands" and removes
  its role as a rescue.

## Effect on IDEA.md (to be applied by the interview session)

- Rules, bonus segments: state that joker and cleaner have no position; the
  joker fills a free slot of the tapped ring.
- "In clarification": the joker entry is settled.
- "Open for the SPEC": the cleaner's position is settled (none); add the
  joker's fill rule.
