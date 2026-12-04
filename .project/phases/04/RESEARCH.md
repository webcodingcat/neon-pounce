## Web Audio on phones

### 1. User activation that may create or resume an AudioContext
- HTML spec "activation triggering input events" (trusted events only): `keydown` (not Esc), `mousedown`, `pointerdown` only if pointerType is mouse, `pointerup` only if pointerType is not mouse, `touchend`. So a touch `pointerdown` does NOT activate; a touch `pointerup` does, as do `click` and `touchend`. Source: https://html.spec.whatwg.org/multipage/interaction.html#tracking-user-activation
- Consequence: creating/resuming in the `pointerup` handler on the canvas is spec-correct. Do not rely on `pointerdown` on phones.
- Chrome's own autoplay article says the event list is "not yet defined consistently across browsers" and recommends `click`; Chrome 71+ starts a context created before a gesture as `suspended`; call `resume()` inside the gesture (returns a promise; check `state` / `statechange`). Source: https://developer.chrome.com/blog/autoplay
- MDN best practice: "create or resume context from inside a user gesture". https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices
- iOS Safari: WebKit bug reports (anecdotal) say `touchstart` does not count, `touchend`/`click` do. I did not find a WebKit statement on `pointerup` specifically. Unclear; safest is to call `ctx.resume()` synchronously in the pointerup handler and also keep a `click`/`touchend` fallback, then check `ctx.state` after the promise settles.
- Pitfall: call `resume()` directly in the handler (no await before it), and re-check the state on every tap, since the state can go back to `suspended`/`interrupted`.

### 2. States on iOS and resume outside a gesture
- MDN `BaseAudioContext.state` values: `suspended`, `running`, `closed`, `interrupted`. `interrupted` = paused by something outside the app (phone call, other app taking audio hardware, laptop lid). Calling `suspend()` during an interruption gives `suspended` at once; calling `resume()` on a suspended context during an interruption gives `interrupted` at once. MDN's example for iOS Safari: `if (ctx.state === "interrupted") ctx.resume().then(() => play())`. https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state
- Chrome shipped the `interrupted` state on desktop and Android 136 (chromestatus link found only via search result, not read: https://groups.google.com/a/chromium.org/g/blink-dev/c/iNj-OIZ1T3Q). Treat both `suspended` and `interrupted` as "needs resume" and also handle `running` with a frozen `currentTime`.
- Audio Session spec: on interruption (e.g. call) the session's audio elements are suspended; when the session becomes active again they resume automatically; if it becomes inactive they do not. https://w3c.github.io/audio-session/
- Whether `resume()` outside a gesture works (on `visibilitychange` visible): UNCLEAR, no official statement. WebKit bug reports are mixed: some say `resume()` alone fails or throws a permission error; one iOS 17.6.1 report says the context returns from interrupted to running by itself when Safari is visible again; `interrupted` is "not a standard state" per a WebKit engineer (https://bugs.webkit.org/show_bug.cgi?id=273511, https://bugs.webkit.org/show_bug.cgi?id=276016). Known workaround: on `visibilitychange` try `resume()` (catch errors), and if `state` is still not `running` (or `currentTime` does not advance) wait for the next tap and call `resume()` there (a `suspend()` then `resume()` pair is the reported fix for stuck `interrupted`). Plan for "must wait for next tap" as the fallback.
- Some bugs only occur in WKWebView (apps), not in Safari itself.

### 3. navigator.audioSession
- Spec: W3C Working Draft, `navigator.audioSession.type` is a writable string. Values: `auto` (default), `playback`, `transient`, `transient-solo`, `ambient`, `play-and-record`. https://w3c.github.io/audio-session/
- Support (MDN browser-compat-data): Safari 16.4 and iOS Safari 16.4; Firefox "preview" only; Chrome and Chrome Android: not supported (version_added false). Marked experimental, not Baseline. https://developer.mozilla.org/en-US/docs/Web/API/Navigator/audioSession . I did not find a Chrome shipping entry (my data may lag; unclear for Chrome 150+).
- Order: spec does not require setting type before creating the context; contexts register with the session at creation, and a later change updates all elements. An `AudioContext` counts as `ambient` element by default and is audible only while running with non-zero samples. With `auto`, the UA picks the effective type from active elements (so an ambient context may mix with / be silenced by the mute switch). Setting `type = "playback"` makes audio play with the iOS silent switch on (behaviour known from WebKit, not stated in the spec text I read; unclear/untested here). Set it early (before first sound) to be safe.
- Feature detection: safe. `if ("audioSession" in navigator) navigator.audioSession.type = "playback";` (wrap in try/catch; no throw expected on unsupported values by the enum, but unconfirmed). Missing in Chrome Android, so it must remain optional.

### 4. Sequencer scheduling, throttling, silencing
- Recommended pattern (web.dev "A tale of two clocks" style): a `setTimeout`/`setInterval` timer, about every 25 ms, schedules all notes that fall into the next ~100 ms on `ctx.currentTime` time; longer lookahead is more resilient but delays tempo changes. https://web.dev/articles/audio-scheduling (I could not load the original article beyond these numbers; they are the article's starting values).
- Background throttling (MDN setTimeout page): Chrome minimal throttling if the page is visible or recently played sound; otherwise timers checked once per second, intensive (1/min) after 5 min hidden and 30 s silent (Chrome 88+). Firefox desktop: no throttling with an AudioContext; Firefox Android up to 15 min for inactive tabs. Safari/iOS not covered by MDN: unclear. Design: pause the sequencer (or silence) when hidden; do not depend on timers in background. https://developer.mozilla.org/en-US/docs/Web/API/setTimeout
- `cancelScheduledValues(t)` cancels all automation events at or after `t` on that AudioParam (it does not hold the current value; `cancelAndHoldAtTime` does, but MDN marks cancel-and-hold support as limited; Firefox lacked it historically, unconfirmed now). https://developer.mozilla.org/en-US/docs/Web/API/AudioParam/cancelScheduledValues
- Silence everything at once: put every voice through one master `GainNode`; to mute: `g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(0, ctx.currentTime)` (or `setTargetAtTime(0, now, 0.01)` to avoid a click). Already scheduled oscillators/buffer sources keep running silently and still cost CPU, so also stop the timer, clear the pending-note list, and `stop()` voices (or `ctx.suspend()` when muted for long). Unmute: the same with the target gain. Do not mute with `gain.value = 0` while automation events are queued; they override it. The "scheduled notes keep running behind a zero gain" point is from the spec model, not a doc quote I verified.

### Versions
- No library; Web Audio is in browsers. Installed versions: none to check. Maintained: spec and MDN current; audioSession is still a Working Draft (last spec copy seen 2024 drafts, current editor's draft read today).
## Canvas glow pre-rendering

Installed versions: not applicable (browser APIs, no package). Date of research: 2026-12-04.

### 1. ctx.filter = "blur()" in Safari / iOS
- Not usable. caniuse (MDN data) lists `CanvasRenderingContext2D.filter` as unsupported in Safari and iOS Safari up to 17.x and "disabled by default" for 18.0 through 27.x. MDN marks it "Limited availability" (not Baseline). Source: https://caniuse.com/mdn-api_canvasrenderingcontext2d_filter and https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/filter
- WebKit work exists (bugs 198416, 275134, 275436 for OffscreenCanvas), but I found no release note saying it shipped enabled. The Safari 26 release notes do not mention it. Source: https://developer.apple.com/documentation/safari-release-notes/safari-26-release-notes.md
- Consequence: setting `ctx.filter` in Safari is silently ignored, so the sprite would be drawn without blur. The project tests WebKit, so do not rely on it.
- A portable way to make the glow once: draw the shape several times with decreasing alpha and increasing lineWidth, or use `shadowBlur` once, only while building the sprite, not per frame. Alternatively use a radial gradient. `shadowBlur` is supported everywhere. The "avoid per frame" advice is in MDN "Optimizing canvas". The one-time use is my inference, not documented.

### 2. OffscreenCanvas 2D in Safari / iOS
- MDN: OffscreenCanvas is Baseline "widely available" since March 2023 (Safari 16.4). MDN page did not give per-context detail, and the 16.4 number comes from general knowledge, not the fetched page. Source: https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas
- Plain `document.createElement("canvas")` for sprites works everywhere and is what MDN's optimizing page shows. Since glow is built on the main thread once, it needs no OffscreenCanvas. Use a normal canvas, or feature-detect `typeof OffscreenCanvas !== "undefined" && new OffscreenCanvas(1,1).getContext("2d")`.
- Not confirmed: any Safari-specific bugs with OffscreenCanvas 2D.

### 3. drawImage of pre-rendered sprites, rotation, "lighter"
- Documented: pre-render repeated drawing to an offscreen canvas and copy it with drawImage. Keep the temporary canvas snug around the content, since copy cost grows with size. Use integer coordinates, and do not scale inside drawImage (cache the needed sizes). Avoid `shadowBlur`. Sources: https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas and https://web.dev/articles/canvas-performance
- Not documented in either page: `globalCompositeOperation = "lighter"` and rotation (`setTransform`/`rotate` before drawImage). Neither page calls them cheap or expensive. Treat "cheap" as likely but unconfirmed, and measure on a real phone. The web.dev article warns that its tips may matter less with GPU-accelerated canvas, so test on target browsers.
- Practical, partly inferred: set composite mode once per frame for all glow draws, and reset transform with `setTransform` rather than `save/restore` per sprite.

### 4. devicePixelRatio cap
- MDN shows sizing the backing store as CSS size times `devicePixelRatio`, then `ctx.scale(dpr, dpr)`. It gives no cap. For speed it says to avoid scaling canvas and, if scaling, use a smaller canvas scaled up by CSS (GPU). Source: Optimizing canvas (link above).
- A cap such as `Math.min(devicePixelRatio, 2)` is not in the docs I read. It is a common practice and my recommendation, not a documented rule. Build sprites at the same capped scale so drawImage does not rescale.

### Status
- Maintained: these are web platform features; no release cycle applies.
