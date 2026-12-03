# UI-SPEC: Neon Pounce

Binding rules for everything the user sees. Whoever builds user interface
follows them and invents nothing on top. What is missing here is added before
it is built. Decisions here the user did not specify are assumptions
(DECISIONS.md "UI look assumed").

## Foundation

- Component library or design system: own components, plain DOM and CSS for
  screens, one `<canvas>` for the board.
- Reference: neon glow on a dark background, synthwave (IDEA.md); no
  reference images were named.

## Colours

- Background: `#0b0618` (near-black violet) with a faint perspective grid in
  `#2a1250` at the bottom third of the start screen only.
- Text: `#f2eaff`; secondary text `#a99cc9`.
- Ring outlines (empty slots): `#3b2a66`, glow off.
- Segment palette, index 0 to 5 (the core's `Colour`), chosen to differ in
  hue and brightness: 0 cyan `#22e6ff`, 1 magenta `#ff3df2`, 2 yellow
  `#ffe23d`, 3 lime `#7dff3d`, 4 orange `#ff8a1f`, 5 violet `#9b6bff`.
- Timer arc: `#22e6ff`, turning `#ff3d6e` below 1 s.
- Danger (mis-tap flash, life lost): `#ff3d6e`. Success (single-colour
  ring): white flash plus the ring's colour.
- Light and dark mode: dark only.

## Typography

- One typeface: system UI stack (`system-ui, -apple-system, "Segoe UI",
  Roboto, sans-serif`), no web font (offline, no licence question).
- Sizes: HUD numbers 20 px bold, tabular figures; headings 32 px bold,
  letter-spacing 0.08 em, uppercase, with a text glow; body text 16 px;
  small print 13 px.

## Spacing and grid

- Base unit 4 px; steps used 4, 8, 12, 16, 24, 32.
- Portrait only; the board is a square of `min(width, height − HUD − 96 px)`
  centred below the HUD. Content width of screens at most 420 px. No
  breakpoints; on landscape the same layout is shown, not optimised.
- Safe areas: padding with `env(safe-area-inset-*)`; `touch-action: none`
  and no text selection on the board; the page never scrolls during play.

## Board

- Centre disc radius 16 % of the board size; the current piece sits in it,
  the timer arc runs around its edge (full circle = full time, shrinking
  clockwise).
- Six rings at 2, 4, 6, 8, 10, 12 o'clock, each drawn as a circle of six
  60° wedges with a small gap; slots at 1, 3, 5, 7, 9, 11 o'clock inside
  each ring. A filled slot is a glowing wedge in its colour.
- The current segment is drawn as a large wedge in the centre at its
  position (same angle as its slot), so the piece's spot is visible at once.
- Joker: a white glowing star (five points) in the centre, no wedge; in a
  ring a filled joker slot is a white wedge with a small star.
  Cleaner: a glowing white circle with a diagonal sweep line (like a wiper),
  no wedge.
- Animations: placement flies the wedge from centre to slot in 120 ms;
  mis-tap shakes the tapped ring and flashes it red for 150 ms; ring clear
  bursts outwards in 300 ms; discard flies off in the swipe direction in
  150 ms. None blocks input.

## Building blocks

Every building block is built once and reused everywhere.

- Button: pill, 48 px high, minimum 160 px wide, 2 px outline in cyan with
  glow, text uppercase 16 px; states default, pressed (filled cyan, dark
  text), disabled (outline `#3b2a66`, no glow). No hover style needed.
- Icon button (pause, mute): 44 × 44 px tap area, 24 px line icon in text
  colour.
- HUD: one row at the top: score (left), level "LV 4" (centre), lives as
  three small hearts and discards as five small slots (right); combo "×3"
  appears under the score only while combo ≥ 2. Pause and mute icon buttons
  at the right end.
- Overlay: full-screen panel over the board with background `#0b0618` at
  96 % opacity, content centred, at most 420 px wide.

## Views

- Start: title "NEON POUNCE" with glow, slogan "Think fast!", best score,
  buttons "Play" and "How to play", mute icon button.
- Game: HUD on top, board below. Nothing else.
- Pause: overlay that hides the board completely: "Paused", buttons
  "Resume", "How to play", "New game".
- How to play: overlay with the position sentence first in large type, then
  at most eight short lines (tap, swipe, mis-tap penalty, timer and lives,
  discards and single-colour, combo, joker and cleaner, blockade), numbers
  from the tuning file; button "Back".
- Game over: overlay "GAME OVER", score large, "Best" (with "New best!"
  when beaten), level, single-colour rings, longest combo, button "Again"
  (primary) and "Menu".
- Resume after reload: the pause view, the board hidden.

## Behaviour

- Loading: the start screen appears as soon as the page has loaded; there
  are no other loading states. Empty states: best score 0 shows "—".
- Errors: none are shown to the player; a broken save is dropped silently.
- Accessibility minimum: all buttons are real `<button>` elements with text
  or `aria-label`; tap areas at least 44 px; text contrast at least 4.5:1
  against the background.

## Language of the interface

- English, short, imperative, informal ("Tap the ring", not "Please
  select"). Slogan "Think fast!".
