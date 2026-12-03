# Phase 04 context

Assumptions accepted without a reply (Accept assumptions: yes).

## Assumptions

- Music plays only while a game runs: it starts with "Play" or "Again" and stops at game over; start and game over screens are silent.
- The music speeds up with the level, from about 110 to about 130 bpm at level 12, with the same loop throughout.
- Music is mixed quieter than the effects.
- Sound is on at first start; the mute button (speaker, crossed out while muted) is on the start screen and at the right end of the HUD, not on the game over screen.
- Muting cuts all sound at once, including a playing effect; unmuting brings the music back at once if a game runs.
- A single-colour ring plays its own brighter sound instead of the normal clear sound; the clear sound rises in pitch with the combo.
- A joker placement sounds like a normal placement; a cleaner shows the clear burst and plays the clear sound without the single-colour flash.
- Timeout and give-up play the life-lost sound and flash the centre disc red briefly; a give-up also flies the piece off like a discard; the last life lost plays the game over sound instead.
- Level-up and a returned discard get no sound or animation of their own.
- A single-colour ring flashes white, then bursts in its colour; a normal clear bursts in its segments' colours.
- After the phone returns from the background, music resumes by itself where the browser allows, otherwise at the next tap on the board.
- Without Web Audio the game runs silently without error, and the mute switch still works and is remembered.
- The board is drawn at most at twice the screen's pixel density.

## Technical choices

- `audio/` sits behind one guarded factory: a missing or throwing AudioContext or a rejected resume() means "no sound" and never throws; `navigator.audioSession.type = "playback"` only after a feature check.
- The context is created and resumed synchronously in the canvas pointerup handler and in button click handlers; on visibilitychange visible a resume() is tried with errors caught; a stuck "interrupted" context gets suspend() then resume() at the next tap.
- All voices go through one master GainNode, the last node before destination; mute sets cancelScheduledValues(now) plus gain.value directly (E9) and stops the sequencer timer.
- Sequencer: a timer about every 25 ms schedules all notes up to ctx.currentTime + about 100 ms; it stops while the page is hidden; audio time never drives game logic.
- `audio/` reacts to the core's event list (one mapping from GameEvent to effect) plus startMusic/stopMusic/setLevel calls from main.ts.
- `storage.ts` gains loadSettings/saveSettings with the validate-and-remove pattern of the best score.
- One shared icon-button builder in `screens/dom.ts` for start screen and HUD, with aria-label and aria-pressed for the mute state.
- `render/`: glow sprites per colour and kind built once with shadowBlur on a normal canvas at the capped DPR and rebuilt on layout change, drawn per frame with drawImage; timer arc glow from layered translucent strokes; ctx.filter is not used.
- `render/` keeps an animation list fed by events and timed by the rAF timestamp; the frame loop keeps drawing while animations run, also when the game is not playing.
- `input.ts` passes the swipe vector as an extra callback argument for the discard direction; the core's Input stays unchanged.
- AV-05 e2e runs in mobile-chromium only (not @webkit), reading the master gain through a test-side AudioNode.prototype.connect probe in the harness, waiting with expect.poll and a deadline; persistence after reload is checked through the settings key and the button state. A host without an audio device (CI on ubuntu) is not checked by E9; the guard covers a failing context.

## Questions

- none
