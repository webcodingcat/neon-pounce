# Stack research (as of 2026-12-03)

Project has no manifest yet (no package.json); all versions below are the current registry/GitHub "latest" values read on 2026-12-03. "Unconfirmed" marks what I could not verify at a primary source.

## 1. Language / build / Node

- Vite 8.4.1 (released 2026-12-02). Engines `^20.19.0 || >=22.12.0`. Vite 8 replaced esbuild/Rollup with Rolldown/Oxc; esbuild is optional now; default build targets raised (Chrome 111, Safari 16.4). Fine for current iOS/Android. https://registry.npmjs.org/vite/latest , https://vite.dev/guide/migration
- TypeScript 7.0.2 (native Go compiler, stable since 2026-07-08). Installing `typescript` gives the new `tsc`; `tsc6` exists for side-by-side use. No stable programmatic API yet (expected in 7.1), so tools that load the TS API (typescript-eslint) cannot use it. Vite/Oxc and Vitest do not need the TS API, so they are unaffected; use `tsc --noEmit` for type checking only. https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/ , https://www.infoq.com/news/2026/08/typescript-7-released/ (secondary; official post was only seen via search listing). Unconfirmed: whether any chosen tool breaks with TS 7 beyond typescript-eslint.
- Node: Node 26 "Lithium" is Active LTS since 2026-10-28 (EOL 2029-04-30, latest 26.14.0); Node 24 "Krypton" is Maintenance since 2026-10-20 (EOL 2028-04-30, 24.23.0); Node 22 is Maintenance, EOL 2027-04-30. https://github.com/nodejs/release#release-schedule , https://nodejs.org/en/about/previous-releases
- Running TS in the CLI simulation: Node's native type stripping is on by default (since 22.18 / 23.6) and Stable (since 24.12 / 25.2). Rules: `.ts` extension in all relative imports; no enums, no runtime namespaces, no parameter properties, no decorators; `import type` required for types; tsconfig is ignored at runtime. Recommended tsconfig: `erasableSyntaxOnly`, `verbatimModuleSyntax`, `module: nodenext`/`rewriteRelativeImportExtensions` (for a Vite app use `moduleResolution: bundler` + `allowImportingTsExtensions` + `noEmit`). Verdict: use `node src/sim/cli.ts` directly, no extra dependency; enforce the restrictions with `erasableSyntaxOnly` so the shared game code also runs in the browser build. https://nodejs.org/docs/latest-v26.x/api/typescript.html
  - tsx 4.23.15 (engines node >=18) is the fallback if a TS feature is needed; vite-node is not needed (Vitest 5 docs do not mention it; status of vite-node itself unconfirmed). https://registry.npmjs.org/tsx/latest
  - Performance: type stripping only affects startup; 5 x 200 seeds x ~250 moves = about 250k moves is trivial for V8. Keep the logic free of per-move allocations anyway.
- Pitfall: Windows dev + CI Linux, so use forward-slash imports and no case-mismatched file names.

## 2. PWA: vite-plugin-pwa

- 2.0.0 (released 2026-10-03; 1.3.0 on 2026-05-05 added Vite 8). Peer deps: vite `^3.1 ... ^8`, workbox-build/workbox-window `^7.4.1`; engines node >=20.19. Maintained (releases through Oct 2026). Verdict: use it. https://registry.npmjs.org/vite-plugin-pwa/latest , https://github.com/vite-pwa/vite-plugin-pwa/releases
- Base path: the plugin takes the manifest `scope` from Vite's `base`. Set `base: '/neon-pounce/'` in vite config (https://vite.dev/guide/static-deploy.html). Docs do not say how `start_url` is derived: set `start_url: '/neon-pounce/'`, `scope: '/neon-pounce/'`, `id` explicitly (unconfirmed default; verify by inspecting the built manifest). https://vite-pwa-org.netlify.app/guide/pwa-minimal-requirements.html
- Minimal: `VitePWA({ registerType: 'autoUpdate', manifest: {...}, workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webp,mp3,m4a,ogg}'] } })`. Audio files must be in the precache glob (default glob excludes them) or offline play loses sound. https://vite-pwa-org.netlify.app/guide/
- iOS: needs `<link rel="apple-touch-icon" sizes="180x180">`, theme-color meta, 192 and 512 icons (docs list these). Safari's manifest support is partial; add `apple-mobile-web-app-capable` meta (from memory, unconfirmed here). Do not rely on `orientation` lock on iOS (MDN-adjacent, unconfirmed; design portrait CSS, show nothing special in landscape).
- Pitfall: an `autoUpdate` reload mid-game would lose state; because state is saved continuously and the game resumes paused, this is acceptable. Use `prompt` mode only if that proves wrong.
- Pitfall: service worker caches under `/neon-pounce/` scope only; test the production build with `vite preview` using the same base.

## 3. Rendering

- Verdict: plain Canvas 2D with pre-rendered glow sprites. Scene is 36 slots + centre + one flying segment + timer arc; no engine needed.
- shadowBlur: web.dev canvas performance guide calls blur "very expensive" and says to avoid it and to pre-render repeating elements on offscreen canvases. MDN: shadowBlur is not affected by the transform, so multiply by devicePixelRatio. Concrete mobile cost numbers: unconfirmed (measure on the user's phone). https://web.dev/articles/canvas-performance , https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/shadowBlur
- Approach: render each coloured wedge + glow once per colour/state into an offscreen canvas (or `OffscreenCanvas`) at devicePixelRatio, then `drawImage` per frame; use `globalCompositeOperation = 'lighter'` for additive glow; cap DPR at 2 or 3; redraw only on change or during animation (timer arc is the main per-frame element). Layer a static background canvas if needed.
- PixiJS 8.23.0 (2026-11-11), maintained, WebGL + optional WebGPU. https://github.com/pixijs/pixijs/releases . Bundle size and glow filter details (pixi-filters) unconfirmed (docs page I read did not state them). Rejected: extra dependency and GPU filter cost for a tiny scene; the simulation must not import it anyway.
- SVG/DOM: rejected for the glow (CSS/SVG blur filters repaint costly on mobile) and for the animation; unconfirmed by measurement.
- Input: pointer events (`pointerdown/up`, `touch-action: none`); tap vs swipe by distance threshold; hit-test geometry (angle + ring) lives in the shared logic so it is unit-testable.

## 4. Audio

- Verdict: plain Web Audio API, procedural synthesis (own small synth + step sequencer for music, one-shot SFX), no Tone.js, no files to license or cache. Alternative if music quality demands it: pre-render once offline to AAC `.m4a` + keep a fallback (see formats).
- Tone.js 15.1.22, last release 2026-07-12, so maintained but slow; bundle size unconfirmed. Rejected: not needed for a short loop and a few SFX. https://registry.npmjs.org/tone/latest , https://github.com/Tonejs/Tone.js/releases
- Formats (if files are used): MP3 and AAC-in-MP4 work in all major browsers; Opus in Safari only inside CAF (MDN) so avoid Ogg/WebM-only delivery. https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Audio_codecs
- iOS/Safari pitfalls:
  - Create/resume the `AudioContext` inside a user gesture handler (first tap on "Play"); keep a single context.
  - On iOS Safari leaving the page, minimizing or screen off sets `AudioContext.state` to `interrupted` (not `suspended`); call `resume()` (await it) on return and on the next tap, and listen to `statechange`. https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state
  - Silent switch: Web Audio defaults to the "ambient" audio session and is muted when the iPhone ringer switch is on; `<audio>`/`<video>` elements ignore the switch. Since iOS 17 `navigator.audioSession.type = 'playback'` makes Web Audio audible with the switch on, but it applies to the whole page and the API is Safari-only, experimental (feature-detect it). Bugs were reported for 17.0-17.3 and for `transient`. Sources: WebKit bug threads via https://lists.webkit.org/pipermail/webkit-unassigned/2024-September/1186593.html (search summary only; page returned 403 for me), https://developer.mozilla.org/en-US/docs/Web/API/AudioSession/type . Decision for the spec: set `playback` if available, so the in-game mute switch is the only control; or accept silence under the ringer switch and say so in "How to play". Unconfirmed on current iOS (26+): exact behaviour; test on the user's iPhone.
  - Provide the mute switch as a gain node ramp to 0 plus stopping the sequencer; persist the setting.
  - Suspend/stop music on `visibilitychange` hidden (also saves battery).

## 5. Tests

- Vitest 5.1.2 (2026-11-25). Requires Vite >= 6.4 (peer `^6.4 || ^7 || ^8`) and Node `^22.12 || ^24 || >=26`; compatible with Vite 8.4.1. Breaking notes that matter: `clearMocks` default true, fake timers also mock `Temporal`, `expect.poll` fails on timeout. https://registry.npmjs.org/vitest/latest , https://vitest.dev/guide/migration
- Playwright (`@playwright/test`) 1.65.2 (2026-12-01); Node 22/24/26 supported; Windows 11 supported. https://playwright.dev/docs/intro
  - Mobile emulation: `devices['iPhone 13']` (WebKit) and a Pixel preset (Chromium; exact preset name unconfirmed, check `playwright.devices`) set viewport, UA, `hasTouch`, `isMobile`. Spread the preset, then override. https://playwright.dev/docs/emulation . Use `page.touchscreen.tap()` / `locator.tap()` (tap API not covered by the page I read; known from Playwright API, unconfirmed here). Swipes: dispatch pointer events or use CDP `Input.dispatchTouchEvent` on Chromium; WebKit has no CDP, so use pointer-event dispatch via `page.mouse` with `hasTouch` (design the swipe detection to work from pointer events).
  - WebKit on Windows: Playwright WebKit runs on Windows/Linux/macOS (BrowserStack guide, secondary; the official docs only say codecs vary per OS and recommend macOS for closest Safari behaviour and Linux as cheapest CI). It is not real iOS Safari; audio/autoplay and storage behaviour must be checked on the real phone. https://playwright.dev/docs/browsers
  - Service worker/offline test: use `context.setOffline(true)` after first load against `vite preview`.
  - CI: `runs-on: ubuntu-latest`, `npx playwright install --with-deps` (add `chromium webkit`), set `globalTimeout` in config, upload report with `actions/upload-artifact`. https://playwright.dev/docs/ci-intro
- Pitfall (project rules): no fixed waits; Playwright auto-wait counts as waits, so set `expect.timeout`/`actionTimeout` short. Use a controllable clock (`page.clock`) for the timer.

## 6. Lint / format

- Biome 2.6.10 (released 2026-12-03), MIT/Apache-2.0, single tool for lint + format + import sorting, one `biome.json`. Verdict: choose Biome. https://registry.npmjs.org/@biomejs/biome/latest , https://biomejs.dev/linter/
- ESLint 10.16.0 + typescript-eslint 8.74.0: typescript-eslint's peer range is `typescript >=4.8.4 <6.1.0`, so it does NOT support TypeScript 7.0.2 without installing a second, older TypeScript. Rejected for that reason (and it needs more config). https://registry.npmjs.org/typescript-eslint/latest
- Biome type-aware rules need a project scan and are slower (not needed here).

## 7. GitHub Pages deployment (current action versions)

From the official Vite guide and the GitHub releases API (checked 2026-12-03):
- actions/checkout v7 (latest tag v7.0.1, 2026-07-20)
- actions/setup-node v7 (latest v7.2.0, 2026-12-02), `node-version: lts/*` (now 26) or pin `26`, `cache: npm`
- actions/configure-pages v6 (v6.0.0, 2026-03-25)
- actions/upload-pages-artifact v5 (v5.0.0, 2026-04-10)
- actions/deploy-pages v5 (v5.0.1, 2026-09-01)
- actions/upload-artifact v7 (v7.0.2, 2026-10-07) for Playwright report. (Playwright docs still show checkout@v6 / upload-artifact@v5; older but not a problem.)
- Workflow: permissions `contents: read, pages: write, id-token: write`; concurrency group `pages`; Settings > Pages > Source = GitHub Actions; build with `base: '/neon-pounce/'`. https://vite.dev/guide/static-deploy.html , https://api.github.com/repos/actions/deploy-pages/releases/latest
- Pitfall: `base` must match the repo name exactly (case sensitive); fetch assets with relative/`import.meta.env.BASE_URL` paths, never `/audio/x.mp3`.
- Pitfall: GitHub Pages sub-path means no origin root: see section 10.

## 8. Seeded PRNG

- Own implementation, about 10 lines: mulberry32 or sfc32 (state is 32-bit ints, deterministic across Node and browsers, `Math.imul`). No library needed (no source consulted; this is a design recommendation). Prefer sfc32 (128-bit state) with a splitmix32-style seeding from one integer; expose `next()`, `int(n)`, `pick`, and state get/set so a running game can be saved and resumed deterministically. Do not use `Math.random` anywhere in the logic; inject clock and RNG.

## 9. Persistence, pause, background

- Storage: use `localStorage` (synchronous, small JSON for high score + game state; ~KBs) with versioned JSON, wrapped in try/catch (private mode / quota). IndexedDB is not needed.
- Eviction: MDN says Safari alone proactively deletes script-written data after 7 days of browser use without user interaction to the origin (when tracking prevention is on); MDN does not state that home-screen apps are exempt, and the WebKit storage-policy post only says best-effort unless `persist()` granted, with heuristics including Home Screen web app. So a non-installed site on iOS can lose high score; installed app is the safe path (exemption itself unconfirmed here). Call `navigator.storage.persist()` and show the user nothing; document in README that data is device-local. https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria , https://webkit.org/blog/14403/updates-to-storage-policy/
- Pause/save: `visibilitychange` to `hidden` is the last reliably observable event; do the save and pause there (also add `pagehide` as belt and braces; mobile Safari may kill a background page without `unload`/`beforeunload`). Save also continuously after every move. https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event . Android Chrome-specific behaviour not separately confirmed.
- Timer: use an injected monotonic clock (`performance.now()`), and on resume do not count the hidden time; game resumes paused.

## 10. Later packaging

- Capacitor 9 (current major): wraps any `dist` folder (`webDir`), needs `index.html` with `<head>`. Compatible as long as the build works from a relative/own base: make `base` configurable (`/neon-pounce/` for Pages, `./` or `/` for Capacitor) and service worker registration optional. https://capacitorjs.com/docs/getting-started . Xcode/Android Studio/Node requirement versions unconfirmed.
- TWA/Bubblewrap: needs `/.well-known/assetlinks.json` at the origin root; a GitHub project page at `user.github.io/neon-pounce/` has no root of its own (root belongs to the user site), so TWA would need a custom domain or a `user.github.io` repo. Capacitor does not have this limit. Without verification the app opens as a Custom Tab with browser UI. https://developer.chrome.com/docs/android/trusted-web-activity/quick-start
- Design rule that keeps both open: no absolute paths, no server dependency, `base` from env.

## Recommended stack

| Part | Choice | Version |
|---|---|---|
| Runtime / CI Node | Node LTS | 26.x (Active LTS; 24.x also works) |
| Language | TypeScript, `erasableSyntaxOnly`, `noEmit` typecheck | 7.0.2 |
| Build | Vite | 8.4.1 |
| PWA | vite-plugin-pwa (+ workbox 7.4.x) | 2.0.0 |
| Rendering | Canvas 2D, pre-rendered glow sprites | built in |
| Audio | Web Audio API, procedural synth | built in |
| PRNG | own sfc32/mulberry32 | none |
| Persistence | localStorage + `storage.persist()` | built in |
| Sim CLI | `node file.ts` (native type stripping) | Node 26 |
| Unit tests | Vitest | 5.1.2 |
| E2E | @playwright/test (Chromium + WebKit, mobile presets) | 1.65.2 |
| Lint + format | Biome | 2.6.10 |
| CI/deploy | checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5, upload-artifact v7 | see section 7 |

Pin exact versions in `package.json` and commit the lockfile.

## Rejected alternatives

- PixiJS 8.23.0: extra dependency, no need for it at this scene size.
- SVG/DOM: blur filter and animation cost on phones.
- Tone.js 15.1.22: not needed; unconfirmed size.
- Pre-rendered audio files: licensing is fine if generated, but adds precache size and format handling; keep as fallback only.
- ESLint 10 + typescript-eslint 8.74: does not support TypeScript 7.
- tsx 4.23.15 / vite-node: unnecessary while code stays erasable-only.
- IndexedDB: no benefit for a few KB of state.
- TWA/Bubblewrap on the Pages sub-path: blocked by the assetlinks.json root requirement (only with a custom domain).

## Open or unclear

- Real-device behaviour of Web Audio vs the iOS silent switch and of audio after returning from background on current iOS.
- Whether home-screen iOS apps are exempt from the 7-day eviction (sources fetched do not state it).
- Mobile cost of `shadowBlur` (no measured source); decide by measurement on the user's phone.
- vite-plugin-pwa's default `start_url` under a sub-base; Playwright Pixel preset name; WebKit-on-Windows only from a secondary source.
- Tone.js and PixiJS bundle sizes.
