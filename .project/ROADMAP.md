# ROADMAP: Neon Pounce

<!-- A milestone is a version: it ends with all end-to-end tests and a tag.
     A phase is a slice of it that runs and can be checked.
     /wcc:report (or /wcc:phase from FEEDBACK.md) inserts feedback
     phases (F1, ...) for reported bugs,
     /wcc:change backlog phases (B1, ...) for backlog items the user takes
     in, and further milestones before "Later".
     A finished phase shrinks to one line; its full entry moves to
     ROADMAP-DONE.md. -->

Play sessions run on the user's phone against `npm run dev:phone` in the
local network. Install and offline on the phone need HTTPS and are checked at
the release (SPEC.md "Release").

## Milestone 1: first version (v1.0.0)

Done: phases 01–05, F1; tag wcc-milestone-1; version v1.0.0

## Milestone 2: polish and balance (v1.1.0)

- [ ] 06 Faster start: level 1 with 4.5 s and earlier level-ups in the
      first levels, retuned until the simulation checks pass, README rules
      table and "How to play" numbers following the tuning file.
      Requirements: LVL-02, LVL-03, SIM-03.
      Depends on: -.
      Success criteria:
      1. A new game gives 4.5 s per piece, level 2 comes at placement 8 and
         level 3 at placement 18.
      2. `npm run sim` passes all checks with the new table and the faster
         beginner bot, whose median game reaches level 7.
      3. On the user's phone the first levels pick up pace quickly enough.
      Stops for: manual check.
- [ ] 07 Settings view: "Settings" replaces "Colours" on the start screen
      and is also reachable from the pause screen, with the palettes and the
      switches "Music" and "Sound effects" (the switches "Reduced effects"
      and "Vibration" follow in phase 08); all remembered across reloads.
      Requirements: AV-10, AV-12, AV-13.
      Depends on: -.
      Success criteria:
      1. "Settings" opens from start and pause screen and returns to where it
         was opened.
      2. Music and effects can be switched off separately; the speaker
         button still silences everything.
      3. Palette and switches survive a reload.
      Stops for: -.
- [ ] 08 Effects and vibration: "Reduced effects" (following the device
      until set), vibration on mis-tap, lost life and cleared ring, and the
      bigger clear burst, score pop-up and board shake.
      Requirements: AV-06, AV-14, AV-15 (adding the switches "Reduced
      effects" and "Vibration" to the "Settings" view of phase 07).
      Depends on: 07.
      Success criteria:
      1. With reduced effects on, the board has no glow and no animations;
         with the device set to reduce motion it starts on.
      2. On an Android phone mis-tap, lost life and cleared ring vibrate
         while "Vibration" is on; on the iPhone the switch is hidden.
      3. A cleared ring bursts with its points rising, a lost life shakes
         the board, and the game stays smooth in level 12.
      Stops for: manual check.

## Later

- Further polish and balance after milestone 2: tuning changes guarded by
  `npm run sim`, visual and sound polish.
- Packaged store apps with Capacitor: Android (STORE-01), iOS (STORE-02).
