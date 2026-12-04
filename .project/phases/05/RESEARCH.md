## PWA shell

Versions: vite-plugin-pwa 2.0.0 installed and current (GitHub release v2.0.0, 2026-10-03; maintained). Peers: vite up to ^8, workbox-build/workbox-window ^7.4.1 (both are regular dependencies, installed with it), Node >=20.19. `@vite-pwa/assets-generator` is an optional peer (^1 or ^2); latest is 2.0.0.
Sources: node_modules/vite-plugin-pwa/dist/index.js (read directly), https://vite-pwa-org.netlify.app/guide/, https://github.com/vite-pwa/vite-plugin-pwa/releases

### 1. autoUpdate vs prompt on an open page
- `registerType: "autoUpdate"` forces `workbox.skipWaiting = true` and `clientsClaim = true`. This only happens when `injectRegister` is `"auto"` or null (index.js:874).
- The generated register code (dist/client/build/register.js) listens for the workbox-window `activated` event with `isUpdate` or `isExternal` and calls `window.location.reload()`, or your `onNeedReload` callback. So yes, an open page is reloaded, possibly mid-game, once the new SW activates.
- This happens only if the app registers through `virtual:pwa-register` (`registerSW`). With the default `injectRegister: "auto"` and no virtual import, a plain `script` registration is injected instead. Docs: "Automatic reload is not automatic page reload", and the page is not reloaded unless `registerSW({ immediate: true })` is called. Even then the new SW takes control without a reload (skipWaiting + clientsClaim). Cached assets of the open page are replaced under it, and lazily loaded chunks of the old build may 404.
- To apply the new version only on the next start, use the default `registerType: "prompt"`. The new SW installs and stays in `waiting`. The `waiting` event fires `onNeedRefresh`. If the app ignores it, the old SW and old page keep running, and the new version takes over once all tabs/windows close and the app is opened again. `updateSW()` sends a skip-waiting message and reloads. Do not call it, or call it only from a "new version, restart" button.
- Plain `skipWaiting: true` without a reload (own `workbox` config, `registerType: "prompt"`, no `onNeedReload`) also does not reload the page. It does swap the cache under the running page, so "prompt" without calling `updateSW` is safer.
- Decision for this project: `registerType: "prompt"` (default), no `onNeedRefresh` handler, or one that only shows a hint.

### 2. NO_SW=1 and dev mode
- `disable: true` skips everything: no manifest file is emitted (`_generateBundle` returns at once, index.js:238), no SW, no register script, no HTML link tag. It does NOT meet "still emit the manifest".
- `injectRegister: false` (or null) alone: the plugin registers nothing, but still emits the manifest and still builds `sw.js` with workbox. The SW file is unused but present. Note that autoUpdate then no longer forces skipWaiting.
- `selfDestroying: true`: emits the manifest and a `sw.js` that unregisters itself and clears caches. Meant for removing an already deployed SW. It would be registered too unless `injectRegister` is false.
- Best fit for NO_SW=1 (inferred from the source, not stated in the docs): `injectRegister: process.env.NO_SW ? false : "auto"` together with `selfDestroying: !!process.env.NO_SW`. This gives a manifest, no registration, and a harmless self-destroying `sw.js` that also cleans browsers that had a real SW before. The stricter alternative is to omit the plugin and ship a static `public/manifest.webmanifest` plus a `<link rel="manifest">`. This was not tested.
- Dev mode (`vite`): `devOptions.enabled` defaults to `false` (index.js:810). No SW is served and none is registered. The manifest is also not served unless `devOptions.enabled` is true (index.js:294), so `<link rel="manifest">` is missing in dev. Dev output goes to `dev-dist` only when enabled.

### 3. Precache contents and navigateFallback
- workbox-build default `globPatterns` is `**/*.{js,wasm,css,html}` (workbox-build types.d.ts), relative to the outDir. So precached: `index.html`, JS and CSS bundles.
- NOT matched by the glob: `version.json` (good: it must stay uncached for update checks, but a SW with `navigateFallback` serves only navigations, so a `fetch("version.json")` goes to network unless you add a route), PNG/SVG icons and `*.webmanifest`.
- The plugin adds these on its own as `additionalManifestEntries`: the manifest file (with an MD5 revision), every file in `publicDir` listed in `includeAssets`, and every manifest icon that exists in `publicDir` (`includeManifestIcons: true` is the default). Icons therefore need to live in `public/`. An SVG emitted from `src` is not picked up.
- `navigateFallback` already defaults to `"index.html"` (index.js:838). Workbox resolves precache URLs relative to the SW location, so it works under `/neon-pounce/` without setting it (inferred, not stated verbatim in the docs). Check in the e2e test that an offline reload under the base path works. `scope` and `start_url` default to the base path; the spec sets them explicitly anyway.
- Watch out: the default `navigateFallback` also answers deep navigations under the base with index.html. That is fine for a single page.

### 4. Manifest icons
- Chrome install criteria (web.dev): `icons` must include a 192px and a 512px icon, plus `name` or `short_name`, `start_url`, `display` of standalone/fullscreen/minimal-ui/window-controls-overlay, and no `prefer_related_applications: true`. The page does not state a format. I found nothing that confirms Chrome Android accepts SVG alone for install. Unclear. Use PNG for 192 and 512; web.dev advises PNG fallbacks beside SVG.
- MDN: SVG is allowed as an icon, with `"sizes": "any"` and `"type": "image/svg+xml"`. It can be listed as an extra entry.
- Maskable: a separate entry with `"purpose": "maskable"` (512x512 PNG, content within the safe zone). Do not use `"any maskable"` (the assets-generator docs advise against it). `purpose` may also be an array in the plugin config; it is joined with spaces (index.js:892).
- Plugin default `theme_color` is `#42b883`. It warns if `theme_color` is missing. Set `theme_color` and `background_color` explicitly.
- Favicon and apple-touch-icon are not manifest fields. Put `favicon.ico`/`favicon.svg` and `apple-touch-icon-180x180.png` into `public/`, add `<link>` tags in `index.html` yourself (`<link rel="apple-touch-icon" href="/neon-pounce/apple-touch-icon-180x180.png">` style, with the correct base), and list them in `includeAssets: ["favicon.ico", "apple-touch-icon-180x180.png"]` so they are precached. The docs state only that `includeAssets` is relative to `publicDir`. The apple-touch-icon use is the generator's documented convention (180x180).

### 5. Producing the PNGs
- `@vite-pwa/assets-generator` 2.0.0 depends on `sharp` ^0.35.4 and `sharp-ico` ^0.1.5. sharp ships prebuilt native binaries (optional per-platform packages), with no compile step on common platforms; I did not verify this for 0.35 on Windows/Linux CI. The tool is a CLI (`pwa-assets-generator --preset minimal-2023-preset public/icon.svg`) and also runs as a plugin option `pwaAssets`.
- Preset `minimal-2023` writes `favicon.ico` (48), `pwa-64x64.png`, `pwa-192x192.png`, `pwa-512x512.png`, `maskable-icon-512x512.png` (white background), `apple-touch-icon-180x180.png`.
- Recommendation under the project rule "no needless dependencies": run the generator once, commit the PNGs under `public/`, and do not add it (or sharp) to devDependencies. Alternatively `npx` it for a one-off run. With the committed approach `npm ci` and CI stay free of native binaries. Not confirmed: whether `npx` on this machine downloads the sharp binary without trouble.

### Pitfalls
- `disable: true` also removes the manifest (see 2).
- The icons must exist in `public/` at config time, or the precache glob misses them.
- `version.json` is emitted by the project's own plugin and is not precached; the SW must not cache it if it is used for update detection.
- The base `/neon-pounce/` must also be reflected in manual `<link>` hrefs. Vite rewrites `href` values in `index.html` for files in `public/` only when they start with `/`.
