# F1 Feedback fixes

Findings from the manual checks of milestone 1 (/wcc:report, 2026-12-04).
The wishes are already worked into IDEA.md, REQUIREMENTS.md, SPEC.md,
UI-SPEC.md, ARCHITECTURE.md and DECISIONS.md; build what those say.

Requirements: UI-06, UI-07, UI-08, AV-07, AV-08, AV-09, AV-10, AV-11.

## Findings

- change (2026-12-04, /wcc:report): Colours hard to tell apart (AV-10, AV-11).
  - The user played on the phone and could hardly tell yellow `#ffe23d` from
    lime `#7dff3d`; they asked for bold, poppy colours.
  - Shown three proposals as board previews; the user wants all three
    selectable, Arcade by default, chosen in a "Colours" view on the start
    screen and remembered on the device.
  - Changed: UI-SPEC.md "Colours" and "Views" (Start, Colours);
    ARCHITECTURE.md `render/palettes.ts`, `screens/colours.ts`, storage and
    "Save format" (optional `palette` in the settings key).
- change (2026-12-04, /wcc:report): No way to abandon a game (UI-06).
  - The user wanted to end a running game and return to the main menu.
  - Chosen: a "Menu" button on the pause screen that discards the game (no
    game-over view, best score unchanged, save removed) and shows the start
    screen.
  - Changed: UI-SPEC.md "Views" (Pause); ARCHITECTURE.md `screens/pause.ts`.
- change (2026-12-04, /wcc:report): "How to play" too thin (UI-03, UI-07, UI-08, DOC-04).
  - The user found the text-only list not detailed enough, wanted pictures
    and an explanation of joker and cleaner.
  - Chosen: eight short pages with pictures in the game look, page 1 the
    position sentence; numbers still from the tuning file.
  - Changed: UI-SPEC.md "Views" (How to play); ARCHITECTURE.md
    `screens/howtoplay.ts`. Existing UI-03 and DOC-04 tests adjust to the
    page structure, not what they check.
- change (2026-12-04, /wcc:report): No music on the start screen (AV-07).
  - During the AV-03 check the start screen was silent; the user wants music
    there too.
  - Chosen: a calm menu loop from the first tap, stopping when a game starts.
  - Changed: SPEC.md "Sound"; ARCHITECTURE.md `audio/`.
- minor (2026-12-04, /wcc:report): Game music too plain (AV-08, AV-09).
  - The user found the music plain; it does not add to the stress.
  - Chosen: 110 to 150 bpm, layers from levels 4, 7 and 10, a driving tick
    while less than a third of the timer is left.
  - Changed: SPEC.md "Sound".
- minor (2026-12-04, /wcc:report): Rings too close together (AV-01).
  - The user found the board cramped; neighbouring rings nearly touch
    (centres at 33.5 %, radius 15.5 % of the board size).
  - Chosen: centres at 35 %, radius 14 %, gap 7 %; the outer edge stays.
  - Changed: UI-SPEC.md "Board". Tap mapping (MOVE-10) follows the layout;
    its tests read the layout, not fixed numbers.
