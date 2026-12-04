## Vibration API

Sources: W3C Vibration API spec (https://www.w3.org/TR/vibration/) and Chromium Blink source `third_party/blink/renderer/modules/vibration/vibration_controller.cc` (https://chromium.googlesource.com/chromium/src/+/main/third_party/blink/renderer/modules/vibration/vibration_controller.cc). I did not run it on a device.

### A second call while a pattern runs
- A new `navigator.vibrate()` call replaces the running pattern. It does not queue.
- Spec: the running instance is aborted, then the new pattern plays.
- Blink: after the activation checks pass, `Cancel()` clears the stored pattern, stops the timer and cancels the running vibration. Then the new pattern starts.
- The call also cancels when the new pattern is `[]`, `0` or `[0]`. It returns true and starts nothing, so `vibrate(0)` is the way to stop.
- Consequence for two events in one step: the second call wipes out the first.
  - `play(events)` should merge them into ONE pattern, for example `[40, 60, 40]` (vibrate, pause, vibrate). Calling `vibrate` twice in a row would play only the second event.
  - Choose a priority or a combined pattern per step. Example: the mis-tap penalty pattern wins, or a "double" pattern covers a two-ring clear.
- The spec also aborts a running pattern when the page's visibility changes.

### Limits
- Spec: at most 10 entries and 10 000 ms per entry. Extra entries are truncated and longer values are clamped to 10 000.
- Blink (actual implementation): `kVibrationPatternLengthMax = 99` entries and `kVibrationDurationMsMax = 10000` ms per entry.
  - Extra entries are cut off and larger values are clamped.
  - A trailing pause (even-length pattern) is dropped.
  - Keep patterns under 10 entries and short to be safe in every browser.
- I found no minimum duration in the spec or Blink code. Very short pulses (a few ms) may not be perceptible on the hardware. This is device-dependent and I could not confirm it.
- The spec allows a user agent to refuse for rate caps or user preference. It names no concrete number.

### User activation
- Sticky activation is required, not transient. After the first tap on the page, later calls are allowed at any time.
- Spec: no sticky activation returns false.
- Blink checks `HasStickyUserActivation()`. Without it, the call returns false and logs a console message ("Blocked call to navigator.vibrate because user hasn't tapped on the frame…").
- Blink also returns false when the page is not visible and inside fenced frames.
- Calls from a game tap handler are always fine. A call before the first interaction is silently refused.

### Return value and errors
- Returns a boolean. True means the pattern was accepted. It returns false when the call was refused (no activation, hidden page, no hardware or a user setting).
- The spec defines no exceptions for refusal. Out-of-range values are clamped, not rejected.
- A non-number or non-array argument is converted by WebIDL (`(unsigned long or sequence<unsigned long>)`). Bad types such as an object may be coerced to 0, and a negative number wraps as an unsigned long. I could not confirm exact coercion per type.
- The API is missing on iOS/Safari (`navigator.vibrate` is undefined). Support on desktop is limited as well.
- For `play(events)`:
  - Guard with `typeof navigator !== "undefined" && typeof navigator.vibrate === "function"`.
  - Wrap the call in `try/catch`.
  - Ignore the boolean result.
  - Only pass arrays of non-negative integers.
