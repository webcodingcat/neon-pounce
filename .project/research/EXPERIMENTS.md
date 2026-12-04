# EXPERIMENTS: Neon Pounce

What the feasibility check tried and what came out of it. The code of the
experiments is deleted; every entry contains what is needed to understand and
repeat the result.

The planning of every phase reads this file, so nothing is found out
twice.

## E1 The balance checks SIM-02 to SIM-06 can pass with the starting numbers of SPEC.md

- Result: confirmed after a change to the beginner bot and the SIM-04 limit (refuted as first specified)
- Checked on: 2026-12-03, with Node 26.13.0 (type stripping), a throwaway TS model of the rules and bots
- By: experiment
- Status: valid

How it was checked:

```
node run.ts   # model of SPEC "Game rules in numbers" + both bots, seeds 1..200 per configuration
              # repeated on seeds 201..400, 401..600, 601..800
```

Observed (SPEC numbers, seeds 1..200): skilled dial 0.5 median 222
placements (SIM-02 pass); beginner median 51 placements, level 4 (SIM-03
pass); best median score at dial 0.5 (SIM-05 pass); skilled beats beginner
on 100 % of seeds (SIM-06 pass). SIM-04 failed with the first beginner
(colour preference, spreads over all rings): median first clear 26, 93 %
later than 20, unchanged by any generator or tuning change. Beginner taking
the fullest fitting ring with probability 0.55, colour ignored: median first
clear 13–14, 10.5–15.5 % later than 20 on four seed ranges; SIM-03 level 4–5,
SIM-06 100 %.

Per dial (median placements / median score / moves with empty / full
stock): 0: 231.5 / 14430 / 0 % / 0 %; 0.25: 222.5 / 15899 / 0 % / 13 %;
0.5: 222 / 16663 / 0 % / 6 %; 0.75: 210 / 15188 / 18 % / 5 %;
1: 183.5 / 12003 / 73 % / 3 %. Skilled game length min/q1/q3/max at 0.5:
121 / 198 / 244 / 333.

Consequence: SPEC.md now has the changed beginner and the limit "median ≤
15". Skilled bots lose almost every life to timeouts, not to blockades (dial
0–0.5: no give-ups; 0.75: 0.43 per game; 1: 1.4), so the timer table sets
the game length. At dial 0–0.5 the stock is never empty; the user judges
that with the report (SIM-08), and tuning may be needed. Skilled bot
thinking time mean 400/500/600/700 ms gives median 266/222/184/153
placements, so SIM-02 is sensitive to it. The `risk` term was dropped (it
could never change a choice). The whole suite (6 × 200 games) runs in
0.23 s in Node and 1.1 s in Vitest, also with a full state copy per step.

## E2 The shared core runs in Node 26 and builds with Vite 8 and TypeScript 7

- Result: confirmed
- Checked on: 2026-12-03, with Node 26.13.0, typescript 7.0.2, vite 8.4.1, vite-plugin-pwa 2.0.0, @types/node 26.6.11
- By: experiment
- Status: valid

How it was checked:

```
tsconfig: module esnext, moduleResolution bundler, allowImportingTsExtensions,
          erasableSyntaxOnly, verbatimModuleSyntax, noEmit, strict,
          types ["node"], lib es2023 + dom
npx tsc --noEmit ; node sim/cli.ts ; npx vite build
```

Observed: all three exit 0; `node sim/cli.ts` prints no experimental
warning. An enum is rejected by tsc (TS1294) and by Node
(ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX).

Consequence: a `test:` key in `vite.config.ts` fails tsc 7 (TS2769) unless
the file starts with `/// <reference types="vitest/config" />` or a
separate `vitest.config.ts` is used. tsc 7 with file arguments needs
`--ignoreConfig` (TS5112); run it without file arguments. `@types/node`
major 26 belongs in devDependencies.

## E3 Playwright covers touch input, fixed randomness, a fake clock and offline reload in Chromium and WebKit on Windows

- Result: confirmed
- Checked on: 2026-12-03, with @playwright/test 1.65.2 (chromium-1255, WebKit), vite preview on port 4173 with base `/neon-pounce/`
- By: experiment
- Status: valid

How it was checked:

```
projects: mobile-chromium = devices["Pixel 7"], mobile-webkit = devices["iPhone 13"],
          desktop-chromium = devices["Desktop Chrome"]
page.addInitScript(() => { crypto.getRandomValues = a => a.fill(42) })
await page.clock.install(); await page.goto(...)
page.mouse.down/move(steps 5)/up -> swipe; page.touchscreen.tap -> tap
context.setOffline(true); page.reload()
```

Observed: 11 passed in 14 s; WebKit launches on Windows; pointer events
arrive in all engines; seed and first piece deterministic; offline reload
works in all three projects, and the service worker controls the page on the
first load.

Consequence: `page.mouse` sends `pointerType "mouse"` even with `hasTouch`,
so input must not filter by pointer type; `touchscreen.tap` sends "touch".
In WebKit, `clock.runFor` with a running animation loop costs about 2 s real
time per virtual second: use `clock.fastForward` or short steps there.
vite-plugin-pwa fills `theme_color`, `background_color` and `lang` with
defaults: set them. The built manifest has `start_url`, `scope` and `id` as
set; with `BASE_PATH=./` paths become relative (Capacitor route works).
Playwright 1.65.2 needs `npx playwright install chromium webkit`.

## E4 Playwright can prove that pinch and double-tap zoom are prevented on the board (UI-05)

- Result: refuted
- Checked on: 2026-12-03, with @playwright/test 1.65.2, chromium-1255, webkit-2388, presets Pixel 7 and iPhone 13
- By: experiment
- Status: valid

How it was checked:

```
node probe.mjs   # page served via page.route; 7 variants of viewport meta and touch-action
                 # double tap (touchscreen.tap x2, 60 ms apart), CDP Input.synthesizePinchGesture,
                 # CDP Emulation.setPageScaleFactor 2; read visualViewport.scale
```

Observed: double tap and synthesized pinch leave `visualViewport.scale` at
1 in every variant, even without any protection, in both engines. Only
`Emulation.setPageScaleFactor` (Chromium only) changes it: scale 2 with the
plain meta, 1 with `maximum-scale=1, user-scalable=no` (touch-action has no
effect on it).

Consequence: UI-05 in e2e is a layout test (no scroll, board inside the
viewport, scale 1); that zoom gestures are blocked needs a manual check on a
real iPhone and Android phone. Protection to build: `touch-action: none` and
`overscroll-behavior: none` on html, body and canvas, no absolutely
positioned canvas (WebKit bug 218015), meta `maximum-scale=1,
user-scalable=no` (honoured by Chrome Android, ignored for pinch by iOS
Safari since iOS 10).

## E5 A `100dvh` layout fills the phone screen without scrolling and Playwright can measure it

- Result: confirmed (emulation only; changing browser bars and safe areas unclear)
- Checked on: 2026-12-03, same setup as E4
- By: experiment
- Status: valid

How it was checked:

```
node probe.mjs   # body height 100dvh, flex column, 80 px HUD, square canvas
                 # read scrollWidth/Height vs clientWidth/Height, innerWidth/Height, canvas rect
```

Observed: Pixel 7 viewport 412 x 839, iPhone 13 390 x 664; `100dvh` equals
innerHeight; scroll size equals client size; canvas 412 / 390 px square fully
inside the viewport. A page with 1500 px extra content gave scrollHeight 1800
against clientHeight 839, so the check detects overflow. Bars never change and
`env(safe-area-inset-*)` is always 0 in emulation. Measuring `100dvh` inside
a flex column gives a shrunk value (759); measure with an absolute probe or
`flex: none`.

Consequence: root `height: 100dvh` with safe-area padding, `html, body {
height: 100%; overflow: hidden }`, board size from a `ResizeObserver` on the
board container rather than `innerHeight`; e2e asserts `scrollWidth <=
clientWidth`, `scrollHeight <= clientHeight`, `visualViewport.scale === 1`
and the canvas rect inside `innerWidth`/`innerHeight`. Bars and notch are part
of the manual check.

## E6 A Playwright spec can import the rules core and compute the same game from the fixed seed

- Result: confirmed
- Checked on: 2026-12-03, with @playwright/test 1.65.2 and Node 26.13.0
- By: experiment
- Status: valid

How it was checked: a spec imported the core with a relative `.ts` path under
the project tsconfig (`allowImportingTsExtensions`, `erasableSyntaxOnly`,
`verbatimModuleSyntax`):

```
import { newGame, step, type Input } from "../src/core/index.ts";
const seed = new Uint32Array(1).fill(42)[0] ?? 0; // app seed after getRandomValues = a => a.fill(42)
const g = newGame(seed); step(g, { type: "tick", ms: 50 });
```

Observed in mobile-chromium, mobile-webkit and desktop-chromium: seed 42
gives current `{"kind":"segment","position":3,"colour":1}`, `step` runs, no
build step or extra config needed. A new game after game over draws seed 42
again. The spec only matches the app if it feeds the same inputs (taps and
ticks with the same `ms`) in the same order, so the app should tick only from
rAF timestamp deltas (see E7).

## E7 The Playwright fake clock drives a requestAnimationFrame loop with exact, controllable frame deltas

- Result: confirmed
- Checked on: 2026-12-03, with @playwright/test 1.65.2 (Chromium, WebKit)
- By: experiment
- Status: valid

How it was checked: a page loop recorded rAF `ts`, `performance.now()` and
`Date.now()` per frame under `page.clock.install({ time: 1_000_000 })`,
`pauseAt(+5000)`, then `runFor(16)` x12, `runFor(200)`, `fastForward(200)`,
waiting while paused, and `resume()`.

Observed, identical in all three projects: rAF `ts` equals
`performance.now()` (virtual ms since install). The fake clock fires a frame
every 16 ms: `runFor(16)` gives one frame, `runFor(200)` 13 frames of delta
16. `fastForward(n)` gives exactly one frame with delta n. A paused clock
fires no frames; `resume()` returns to real time. Real time per 200 virtual
ms: Chromium about 2 ms either way; WebKit about 380 ms with `runFor`, about
29 ms with `fastForward`.

Consequences: the app ticks with `ts - lastTs` and treats the first frame
after load as a baseline only (its delta is unpredictable). A delta cap in the
app (100 ms) also clamps a `fastForward` frame, so the spec clamps the same
way or steps below the cap. Prefer `fastForward` in WebKit; never
`waitForTimeout` while the clock is paused.

## E8 Mouse taps and drags on the canvas give matching pointer events; a drag released outside the canvas needs pointer capture

- Result: confirmed (with a finding)
- Checked on: 2026-12-03, with @playwright/test 1.65.2 (Chromium, WebKit)
- By: experiment
- Status: valid

How it was checked: a 400x400 canvas with `touch-action:none` logged pointer
events for `page.mouse` sequences: a 10 px tap, a 200 px drag inside, and a
drag ending outside the canvas, with and without
`canvas.setPointerCapture(e.pointerId)` in the pointerdown handler.

Observed: in desktop-chromium the tap and the drag each give `pointerdown` and
`pointerup` at exact coordinates, `pointerType` "mouse". Without capture a drag
released outside the canvas gets no `pointerup` (the swipe is lost and the
press stays set); with capture `pointerup` arrives in all three projects.
mobile-webkit coordinates are off by up to about 0.8 px, so tests aim well
inside or beyond the 30 px tap threshold. Consequence: `src/app/input.ts`
should take pointer capture on pointerdown (a repair, no interface change).

## E9 Web Audio runs in the mobile-chromium e2e project and a test-side probe can read the master gain; Playwright's WebKit on Windows has no Web Audio

- Result: confirmed for mobile-chromium; refuted for mobile-webkit (no Web Audio API at all)
- Checked on: 2026-12-04, with @playwright/test 1.65.2 (chromium-1255, Chrome/159; webkit-2388, Version/27.2), Node 26.13.0, a page served on localhost, `devices["Pixel 7"]` with `hasTouch` and `devices["iPhone 13"]`
- By: experiment
- Status: valid

How: a test page imitated the planned `audio/` module (context created on the first tap, master `GainNode` connected to `destination`, quiet oscillator, `resume()` when not running, `muted` read from `localStorage["neon-pounce:settings"]` and saved as `{format:1, muted}`). A test-side init script, loaded with `page.addInitScript` like the crypto override, wraps `AudioNode.prototype.connect` and records every node connected to an `AudioDestinationNode` as a master; `read()` returns the last master's `context.state`, `context.currentTime` and `gain.value`. Each case ran with and without `page.clock.install` plus `pauseAt`, as the harness does.

Observed:

- mobile-chromium: a context created without a gesture is `suspended`; after a tap and `resume()` it is `running` about 0.4 s later in real time, also under the paused fake clock. The fake clock does not move the audio clock (`fastForward(60000)` moved `currentTime` by 0.01 s). Mute with `setValueAtTime(0, now)` reads 0 only after the next render quantum (poll needed); mute with `cancelScheduledValues` plus `gain.value = 0` reads 0 at once. After a reload with muted saved, the master gain starts at 0; unmuting brings it to 1. 7/7 passed.
- mobile-webkit: `AudioContext`, `webkitAudioContext`, `AudioNode`, `GainNode`, `AudioParam` are all undefined; `HTMLAudioElement` exists. `navigator.audioSession` is undefined there and in Chromium.

Consequences:

- `audio/` treats a missing constructor, a throwing constructor and a rejected `resume()` as "no sound" and never throws; game, mute switch and its saved setting work without sound. `navigator.audioSession.type` is set only after a feature check. Without the guard every `@webkit` e2e test would fail at the first tap.
- The audio half of AV-05 can be proved in mobile-chromium only; that test is not tagged `@webkit`, and the probe tolerates missing Web Audio.
- The probe finds the master as the node connected to `destination`, so the master `GainNode` must be the last node before it (no compressor after it).
- "Silences at once" is cheapest to prove when mute sets `cancelScheduledValues` plus `gain.value` directly.
- The audio clock is always real time while the Playwright clock is faked: the sequencer schedules up to `ctx.currentTime + lookahead` and never one note per timer tick; audio time never drives game logic.
- `ctx.state` becomes `running` asynchronously; tests wait with `expect.poll` and a deadline.
- A host without an audio device was not checked; the e2e tests run locally only.

Repeat: build such a page and probe, run with `npx playwright test --config <config>` from the repository root with the project's own Playwright.

## E10 Page lifecycle in Playwright: background, reload and a discarded tab in mobile-chromium and mobile-webkit

- Result: confirmed with one limit: no Playwright or CDP call puts a page truly into the background; a test-side override of `document.visibilityState` is the only way, and it works in both engines
- Checked on: 2026-12-04, with @playwright/test 1.65.2 (chromium-headless-shell, WebKit), Node 26.13.0, Vite 8.4.1, vite-plugin-pwa 2.0.0 (generateSW), `vite preview` with base `/neon-pounce/`, `devices["Pixel 7"]` plus `hasTouch` and `devices["iPhone 13"]`
- By: experiment
- Status: valid

How: a small stand-in app (rAF timer while "playing"; saves `{format, ms, status, via, at}` to `localStorage` on `visibilitychange` hidden and on `pagehide`, pausing first; logs every lifecycle event; restores a save as "paused"; a vite-plugin-pwa service worker precaches the build). Each test opened the page like `e2e/harness.ts` (`clock.install`, `goto`, `pauseAt`, frames by `fastForward(50)`). Final run `--repeat-each 3`: 60 passed, 12 skipped (Chromium-only cases in WebKit).

Background (test side, both engines):

```ts
await page.evaluate(() => {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
  Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
  document.dispatchEvent(new Event("visibilitychange"));
});
```

Discarded-tab stand-in (both engines): capture listeners added in `addInitScript` (before the app's) stop `pagehide`, `visibilitychange`, `beforeunload` and `unload` once `window.__discarding = true`; the test hides by override (the app saves), sets the flag, calls `page.close()` and opens a new page in the same context.

Observed:

- A second page with `bringToFront`, CDP `Page.setWebLifecycleState frozen`, `Emulation.setFocusEmulationEnabled false`, `Browser.setWindowBounds minimized` (headless shell, new headless, headful) and `Target.createTarget` all leave the page `visible` with no event; `Page.setVisibility`, `Emulation.setVisibility`, `Emulation.setPageVisibility` do not exist. The override runs the app's listener in both engines; switching back fires `visibilitychange:visible`.
- `page.reload()` under the paused fake clock fires `beforeunload`, `pagehide:persisted=false`, then `visibilitychange:hidden` in both engines; the save survives exactly and comes back "paused".
- `page.close()` fires `pagehide` and `visibilitychange:hidden` in both engines even with `runBeforeUnload: false` (plus `beforeunload` first with `true`), so it is no valid discard stand-in. With the blockers only the override hide is logged and the new page restores the save exactly. CDP `Page.crash` (Chromium only, about 3.6 s per test) also keeps a save written before it.
- Offline: after `navigator.serviceWorker.controller` is set (poll with `expect.poll`), an offline reload and an offline new page both serve the app and restore the save exactly in both engines; the fake clock drives frames again after the restore.

Consequences:

- SAVE-02 is tested with the visibility override as a shared helper in `e2e/harness.ts` (`hide()`/`show()`); the app reads `document.visibilityState`/`document.hidden` on each event and never caches it.
- SAVE-03 for a reload uses `page.reload()`; for a discarded tab the blocker stand-in above, not a plain `close()`.
- The save on `visibilitychange` hidden carries a discard; `pagehide`/`beforeunload` must not be the only save points. On unload `pagehide` comes before `visibilitychange`, so both handlers write the same paused state.

Pitfalls: blockers added later through `evaluate` work in WebKit but not in Chromium; `serviceWorker.controller` can be null right after `ready` (poll, never `waitForTimeout`); a new page gets `clock.install` and `pauseAt` again; closing the restored page saves again with a new `at`, so do not compare save timestamps; WebKit takes about 1 s per lifecycle test, Chromium about 0.4 s.

## E11 A Playwright test reads the centre segment's colour from `#board-canvas` and tells a drawn small canvas from a blank one, in mobile-chromium and mobile-webkit

- Result: confirmed in both engines; the pixel inside the centre wedge is exactly min(255, palette colour + `#0b0618`) per channel, and drawn and blank small canvases separate with no overlap, also under the paused fake clock.
- Checked on: 2026-12-04, @playwright/test 1.65.2, Node 26.13.0, Vite 8.4.1, `devices["Pixel 7"]` + `hasTouch` (DPR 2.625, capped to 2) and `devices["iPhone 13"]` (DPR 3, capped to 2)
- By: experiment
- Status: valid

How: a throwaway Vite page ran the product's real drawing path (`resizeCanvas`, `buildSprites` with shadowBlur, `drawBoard` with the "lighter" composite and the timer arc) for 3 palettes × 6 colours × 6 positions × 3 ring fillings (324 boards per engine), opened like `e2e/harness.ts`, and read 1×1 `getImageData` samples on a grid around the centre wedge's bisector.

Observed: deviation 0 at radius fractions 0.45 to 0.95 of the sprite radius `0.9·centreRadius` and up to ±25° off the bisector, with full rings, joker rings and the timer arc; nearest match 324/324, smallest margin 16 (Candy orange vs Arcade orange). Points below 0.35 lie in the wedge gap. WebKit reports no `colorSpace`, values exact anyway. Small 160×120 canvas: 0 lit pixels blank or background-only, about 34,600 drawn (also when drawn while hidden); drawn in `requestAnimationFrame` it stays blank until `page.clock.runFor(50)`.

Consequences:

- AV-10 is proved without a test hook: take position and colour index from the save mirror (E6), sample at 0.55 × `0.9·centreRadius` along `slotAngle(position)` (layout from `computeLayout` of the board box) at `floor(css · min(devicePixelRatio, 2))`, compare with min(255, palette hex + background), tolerance ±8 per channel.
- Candy and Signal share colour 1 (`#ff3df2`): a test telling palettes apart checks a segment whose colour index is not 1.
- A palette change rebuilds the sprites and invalidates the sprite cache in `board.ts`, which keys only on size and pixel ratio.
- UI-07: a picture counts as drawn when more than 1 % of its pixels are lit (alpha > 200 and a channel differs from `#0b0618` by more than 40); pictures and palette previews draw synchronously when built or shown.

Pitfalls: read only after a frame and after animations have run out (advance at least 300 ms of fake time after an input); never sample below radius fraction 0.45; use the capped pixel ratio; 1×1 reads only (a full readback costs about 35 ms); not checked on a real iOS device or with GPU rasterisation.

## E12 `navigator.vibrate` and prefers-reduced-motion in Playwright mobile-chromium and mobile-webkit, and on real devices

- Result: confirmed. Chromium has `navigator.vibrate`, WebKit does not; a call works after any earlier tap (sticky activation); reduced motion can be set per context or per page and is read correctly by `matchMedia`.
- Checked on: 2026-12-04, @playwright/test 1.65.2, Node 26.13.0, `devices["Pixel 7"]` + `hasTouch` (Chrome/159) and `devices["iPhone 13"]` (WebKit, Version/27.2); real-device support from MDN and caniuse.
- By: experiment (Playwright), documentation (real devices)
- Status: valid

How: a routed test page (`context.route` + `page.goto`) logged `"vibrate" in navigator`, return values of `navigator.vibrate` at load, at a tap and 6 s after a tap, `navigator.userActivation`, and `matchMedia("(prefers-reduced-motion: reduce)").matches` under the context option `reducedMotion` and under `page.emulateMedia`; a stub put into `Navigator.prototype` by `addInitScript` recorded the vibrate calls.

Observed: Chromium `vibrate` exists; at load without a tap it returns `false` and logs "Blocked call to navigator.vibrate because user hasn't tapped on the frame"; 6 s after one tap it returns `true` (sticky activation is enough). WebKit has no `vibrate`. The stub recorded `[40]`; `delete Navigator.prototype.vibrate` hides the API in Chromium. `reducedMotion: "reduce"` in `use` gives `matches === true` at load in both engines, on new pages and after reload; `emulateMedia` flips `matches` at once and survives reload but does not carry over to a new page. caniuse: Vibration not in Safari iOS up to 27.2, not in Firefox Android or Firefox desktop from 129 on, but in Chrome Android, Samsung Internet and desktop Chrome; prefers-reduced-motion in Safari iOS since 10.3 and in Chrome Android.

Consequences:

- `haptics.ts` `supported` = `typeof navigator.vibrate === "function"`; the switch also shows on desktop Chrome, where vibrating has no effect.
- Every vibration comes after the player's first tap, so a mis-tap, lost life or cleared ring may vibrate outside the tap handler.
- AV-14 patterns are unit-tested with a fake `navigator.vibrate`; "switch hidden" is an e2e check in mobile-webkit without a stub (or in Chromium with the API deleted by `addInitScript`).
- AV-06 e2e: `test.use({ reducedMotion: "reduce" })` for "follows the device"; the app reads `matches` at each start, never relies on `change` events.

Pitfalls: Chromium `page.evaluate` counts as a user tap (`hasBeenActive` is already true), so the blocked case cannot be shown through evaluate; `addInitScript` does not run with `setContent`; `emulateMedia` covers one page only; `change` events after `emulateMedia` are unreliable; `page.tap()` timed out in WebKit on Windows (use `click()`); no check on a real Android phone (silent mode or battery saver may suppress vibration).

Sources:
- https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate
- https://caniuse.com/vibration
- https://caniuse.com/prefers-reduced-motion

## E13 Balance with the phase 06 level table and the old beginner bot (phase 06)

- Result: refuted. With L1 0/4.5 s, L2 8/4.3 s, L3 18/4.1 s, L4 40/4.0 s (rows 5-12 unchanged) and the beginner bot of milestone 1 (900 ms + exponential mean 1200 ms), SIM-03 fails on seeds 1-200, 201-400, 401-600 and 601-800: median beginner level 3, 79-99 of 200 reach level 4; the beginner's median game drops from 53 to 34 placements. The skilled bots barely change (SIM-02 224 at dial 0.5).
- Checked on: 2026-12-04, Node 26.13.0, a scratch copy of `sim/` with the level rows overridden.
- By: experiment
- Status: valid

Moving level 4 to placement 30 would pass (131-136 of 200 reach level 4), but the user raised goal 2 to level 7 and made the beginner bot faster instead (E14). The SIM-04 first-clear median sits at 15 on seeds 1-200 with L1 4.5 s / L2 4.3 s; L2 at 4.4 s would give 14.5.

## E14 Beginner bot reaching level 7 (phase 06)

- Result: confirmed. With the phase 06 level table (L7 from placement 95) only the exponential mean of the beginner's thinking time changes: 900 ms + exponential mean 700 ms; error rate 0.08 and fill probability 0.55 stay. SIM-03 with limit "median level at least 7" and SIM-02, SIM-04, SIM-05, SIM-06 pass on all four seed ranges.
- Checked on: 2026-12-04, Node 26.13.0, the repo's `sim/play.ts` `playGame`, `sim/bots.ts` `skilledBot`, `sim/checks.ts` `evaluateChecks`, a parametrised copy of the beginner bot.
- By: experiment
- Status: valid

Numbers (seeds 1-200 / 201-400 / 401-600 / 601-800):
- 900+1200 ms: median 35 placements, level 3, 0/200 reach level 7.
- 900+800: median level 7, 107-112/200 reach level 7 (too thin).
- 900+700 (chosen): median 120-124.5 placements, score 6163-6580, level 8 (7.5 on 601-800), 155-169/200 reach level 7, first clear median 13-14 with 7-12.5 % late, SIM-06 199-200/200.
- 900+600: level 9, 187-196/200, SIM-06 197-199/200.
- Means of 1.1 s and below fail SIM-06 (137-157/200).

Expected `npm run sim` output with the chosen bot:

```text
beginner: 200 games, placements median 121 (min 44, max 184)
skilled: 200 games, placements median 230 (min 106, max 337)
skilled: 200 games, placements median 223.5 (min 120, max 322)
skilled: 200 games, placements median 224 (min 120, max 327)
skilled: 200 games, placements median 214.5 (min 67, max 308)
skilled: 200 games, placements median 186 (min 81, max 325)
SIM-02: pass (median placements 224 (skilled, dial 0.5), limit 150 to 300)
SIM-03: pass (median level 8 (beginner), limit at least 7)
SIM-04: pass (median first clear 14, 12.5 % later than 20 or never (beginner), limit median at most 15, 5.0 % to 25.0 % late)
SIM-05: pass (best median score 17855.5 at dial 0.5, limit best at dial 0.25, 0.5, 0.75)
SIM-06: pass (skilled (dial 0.5) wins 200 of 200 seeds (100.0 %), limit at least 90.0 %)
Report written to sim/report.md
```

Pitfalls: the exponential tail decides, not the base or the error rate (700+exp(900) reaches only median level 6 at the same mean of 1.6 s; at L7's 3.3 s timer mean 1200 times out 13.5 % of pieces, mean 700 only 3.2 %). Error rate and fill probability alone cannot reach level 7; fill >= 0.85 breaks SIM-04. The beginner constants and the SIM-03 limit are module constants in `sim/bots.ts` and `sim/checks.ts`.

## E15 A test-side probe tells music voices from effect voices in mobile-chromium under the paused fake clock (phase 07, AV-13)

- Result: confirmed for mobile-chromium; mobile-webkit has no Web Audio (E9) and the probe stays inert there without errors.
- Checked on: 2026-12-04, @playwright/test 1.65.2 (mobile-chromium `devices["Pixel 7"]` + `hasTouch`, mobile-webkit `devices["iPhone 13"]`), the real app built and served with `vite preview`, `e2e/harness.ts` (`Game.open`, `clock.install` + `pauseAt`, `fastForward` frames).
- By: experiment (3 tests x 10 repeats in mobile-chromium, all passed; 1 in mobile-webkit)
- Status: valid

How: an init script returns early when `AudioNode`, `AudioDestinationNode` or `AudioScheduledSourceNode` is missing. Otherwise it wraps `AudioNode.prototype.connect` (records edges to an `AudioNode` only, returns the original result), records the node connected to `AudioDestinationNode` as master and the first node connected to each master as its music bus, and wraps `start` on `AudioScheduledSourceNode.prototype` and on `AudioBufferSourceNode.prototype` (it has its own `start`). On each `start` it walks the graph from the source to the node before the master: the bus means music, anything else an effect. A read returns music, effect and unknown counts, `master.gain.value`, `context.state` and `context.currentTime`.

Observed: the first music starts are there right after `game.play()` with no frame (`resume().then(syncMusic)` ticks at once); right after Play there were 5 (menu loop briefly, then game loop). Later starts need frames and real time: 3 more took 22 to 133 frames (280 to 730 ms real time), so no fixed frame count is reliable. Game loop and menu loop classify as music, placement +2 effects, swipe-discard +1 effect, never unknown. A placement tap's effects are readable right after `game.tap()`. Muted, a window of "audio clock +0.5 s and at least 10 frames" (42 to 86 frames) gave 0 music starts and a tap 0 effects; unmuted the same window gave 6 to 7 music starts. mobile-webkit: read is `null`, no page errors.

Consequences:

- AV-13 is proved in mobile-chromium only, with this probe extending `e2e/audio-probe.ts`; the master reading for AV-05 stays.
- The music bus stays the first node connected to the master, and effects connect their per-voice envelope to the master only when they play; an effects bus created before the music would need a different probe rule.
- "Music plays" is a condition polled while stepping frames, deadline about 3 s; "no music" is 0 music starts while the audio clock advances 0.5 s and at least 10 frames pass, paired with the same window giving starts when music is on; cheapest on the start screen. Count deltas, not totals.

Pitfalls: `currentTime` stays 0 for about 0.3 s after "running"; classify at `start()` time, since `onended` disconnects the graph.

## E16 A Playwright test tells glow from no glow and sees the flight, shake and score pop-up after an input, and none of them with reduced effects (phase 08, AV-06, AV-15)

- Result: confirmed in mobile-chromium and mobile-webkit, each check with a wide margin.
- Checked on: 2026-12-04, @playwright/test 1.65.2, Node 26.13.0, Vite 8.4.1; `devices["Pixel 7"]` + `hasTouch` (board 412 CSS px) and `devices["iPhone 13"]` (board 390), DPR capped at 2, clock as in `e2e/harness.ts` (`FRAME_MS` 50).
- By: experiment (a throwaway page running the real `drawBoard`, `buildSprites`, `createAnimations` and `attachInput`, with prototypes of shake and pop-up; reduced effects emulated by a no-op `shadowBlur` and no animations)
- Status: valid

Observed:

- Glow: a 1x1 sample at 0.55 x `0.9·centreRadius` and ±32° from the centre wedge's bisector reads deviation 62–72 with glow and 0 without; ±40° is too weak, and outside the wedge's arc the timer arc and outline interfere.
- Flight: the tap's own redraw shows p = 0; the first frame after it (+50 ms, p = 50/`PLACE_MS` = 0.42) shows the piece at the eased anchor plus 0.55 x `ringRadius` along `slotAngle(P)` in its exact colour; reduced, the settled board (background where the slot points away from the centre, i.e. P = R or R+1 mod 6).
- Shake: in the frame of the lost life the left half of a row at `ring4.y − 0.3·ringRadius` (clear of the timer arc) differs from the settled row in 100–150 pixels (with offset largest at p = 0), and in 0 reduced.
- Pop-up: an 80x30 CSS px box around the rising "+points" text differs from the settled board in 1,188–3,288 of 9,600 pixels between 350 and 600 ms; 0 reduced. Near-white counting fails after 150 ms (fade).
- Cost: building a text sprite 0.05–0.16 ms; per frame a text sprite 0.01–0.7 ms (slowest in WebKit), layered strokes 0.03–0.10 ms; whole board frame 1.3–2.8 ms.

Consequences:

- AV-06 glow e2e samples the centre wedge side gap as above after at least 300 ms without animation: glow means deviation ≥ 30, none means ≤ 8.
- Animation e2e reads the frame right after the input (one `game.frame()`), computing the flight point from `PLACE_MS` and `FRAME_MS`; the shake is the most reliable sample and needs its offset largest at p = 0 (cosine or (1 − p) amplitude, not a sine starting at 0).
- The pop-up check compares its box with the settled board between 400 and 650 ms: more than 500 changed pixels with effects, 0 reduced.
- The shake is a translate inside the canvas transform (background filled without it); a CSS transform is invisible to `getImageData`.
- The pop-up is drawn with layered strokes plus `fillText`, or a sprite without scaling; both are far below the frame budget.
- Not checked: real phones, Candy and Signal palettes, the final phase-08 code.
