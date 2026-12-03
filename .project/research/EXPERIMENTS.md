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
