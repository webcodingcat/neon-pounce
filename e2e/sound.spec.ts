import { expect, type Page, test } from "@playwright/test";
import {
  installAudioProbe,
  type MasterReading,
  readMaster,
  readVoices,
  type VoiceCounts,
} from "./audio-probe.ts";
import { FRAME_MS, fittingRing, Game } from "./harness.ts";

const SETTINGS_KEY = "neon-pounce:settings";
/** Deadline for the master to appear after the first tap on the board. */
const MASTER_DEADLINE_MS = 3_000;
/** Deadline for a new music voice while frames are stepped (E15). */
const MUSIC_DEADLINE_MS = 3_000;
/** The E15 window: the audio clock advances this far and at least this many frames pass. */
const WINDOW_AUDIO_S = 0.5;
const WINDOW_MIN_FRAMES = 10;
/** Real-time deadline for the window (E15 saw up to 86 frames). */
const WINDOW_DEADLINE_MS = 8_000;

/** Waits until the probe has found the master; fails if none appears in time. */
async function master(page: Page): Promise<MasterReading> {
  await expect
    .poll(() => readMaster(page), {
      message: "no master gain connected to the destination after the first tap",
      timeout: MASTER_DEADLINE_MS,
    })
    .not.toBeNull();
  const reading = await readMaster(page);
  if (!reading) throw new Error("master disappeared");
  return reading;
}

/** Reads the master once, without waiting. */
async function readNow(page: Page): Promise<MasterReading> {
  const reading = await readMaster(page);
  if (!reading) throw new Error("no master gain");
  return reading;
}

/** Waits until the probe has found the master and returns the voice counts. */
async function voices(page: Page): Promise<VoiceCounts> {
  await expect
    .poll(() => readVoices(page), {
      message: "no master gain connected to the destination",
      timeout: MASTER_DEADLINE_MS,
    })
    .not.toBeNull();
  return voicesNow(page);
}

/** Reads the voice counts once, without waiting. */
async function voicesNow(page: Page): Promise<VoiceCounts> {
  const counts = await readVoices(page);
  if (!counts) throw new Error("no master gain");
  return counts;
}

/** Steps frames with `advance` until a new music voice starts; fails after the deadline. */
async function expectMusicStarts(page: Page, advance: () => Promise<void>): Promise<void> {
  const base = await voicesNow(page);
  const until = Date.now() + MUSIC_DEADLINE_MS;
  let now = base;
  while (now.music === base.music && Date.now() < until) {
    await advance();
    now = await voicesNow(page);
  }
  expect(now.music - base.music, "new music voices before the deadline").toBeGreaterThan(0);
}

/** New music voices while the audio clock advances 0.5 s and at least 10 frames pass (E15). */
async function musicInWindow(page: Page, advance: () => Promise<void>): Promise<number> {
  const base = await voicesNow(page);
  expect(base.state).toBe("running");
  const until = Date.now() + WINDOW_DEADLINE_MS;
  let now = base;
  let frames = 0;
  while (frames < WINDOW_MIN_FRAMES || now.currentTime < base.currentTime + WINDOW_AUDIO_S) {
    if (Date.now() > until) throw new Error("the audio clock did not advance in time");
    await advance();
    frames += 1;
    now = await voicesNow(page);
  }
  return now.music - base.music;
}

function settingSwitch(page: Page, name: "Music" | "Sound effects") {
  return page.getByRole("switch", { name, exact: true });
}

/** Opens "Settings", flips the switch `name` to `on`, and goes back. */
async function setSwitch(page: Page, name: "Music" | "Sound effects", on: boolean): Promise<void> {
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  const toggle = settingSwitch(page, name);
  await expect(toggle).toHaveAttribute("aria-checked", String(!on));
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", String(on));
  await page.getByRole("button", { name: "Back", exact: true }).click();
}

/** Pauses the running game and ends it through "Menu". */
async function pauseToStart(game: Game): Promise<void> {
  await game.pause();
  await game.page.getByRole("button", { name: "Menu", exact: true }).click();
  await expect(game.page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
}

async function storedSettings(page: Page): Promise<unknown> {
  const raw = await page.evaluate((key) => localStorage.getItem(key), SETTINGS_KEY);
  return raw === null ? null : JSON.parse(raw);
}

test.describe("Sound", () => {
  // Gain checks need Web Audio, which Playwright's WebKit on Windows lacks (E9):
  // this test runs in mobile-chromium only (not tagged @webkit).
  test("AV_05_Silence", async ({ page }, testInfo) => {
    await installAudioProbe(page);
    const game = await Game.open(page, testInfo);
    await game.play();
    await game.tap(fittingRing(game.state));

    expect((await master(page)).gain).toBeGreaterThan(0);

    const mute = page.getByRole("button", { name: "Mute" });
    await mute.click();
    // Read once right after the click: the silence is immediate, not polled.
    expect((await readNow(page)).gain).toBe(0);
    await expect(mute).toHaveAttribute("aria-pressed", "true", { timeout: 2_000 });

    await mute.click();
    expect((await readNow(page)).gain).toBeGreaterThan(0);
    await expect(mute).toHaveAttribute("aria-pressed", "false", { timeout: 2_000 });
  });

  test("AV_05_Remembered @webkit", async ({ page, browserName }, testInfo) => {
    await installAudioProbe(page);
    const game = await Game.open(page, testInfo);
    const mute = page.getByRole("button", { name: "Mute" });

    await expect(mute).toHaveAttribute("aria-pressed", "false", { timeout: 2_000 });
    await mute.click();
    await expect(mute).toHaveAttribute("aria-pressed", "true", { timeout: 2_000 });
    expect(await storedSettings(page)).toEqual({ format: 1, muted: true });

    await game.reload();
    await expect(mute).toHaveAttribute("aria-pressed", "true", { timeout: 5_000 });

    await game.play();
    await game.tap(fittingRing(game.state));
    if (browserName === "chromium") {
      expect((await master(page)).gain).toBe(0);
    }

    await mute.click();
    await expect(mute).toHaveAttribute("aria-pressed", "false", { timeout: 2_000 });
    expect(await storedSettings(page)).toEqual({ format: 1, muted: false });
  });

  // The voice checks below need Web Audio (E9, E15): mobile-chromium only.
  test("AV_13_Music", async ({ page }, testInfo) => {
    await installAudioProbe(page);
    const game = await Game.open(page, testInfo);
    const startFrame = () => page.clock.fastForward(FRAME_MS);
    await game.play();
    await game.tap(fittingRing(game.state));
    await voices(page);
    await pauseToStart(game);
    expect(
      await musicInWindow(page, startFrame),
      "music in the window with music on",
    ).toBeGreaterThan(0);

    await setSwitch(page, "Music", false);
    expect(await musicInWindow(page, startFrame), "music in the window with music off").toBe(0);

    const before = await voicesNow(page);
    await game.play();
    await game.tap(fittingRing(game.state));
    const after = await voicesNow(page);
    expect(after.effect - before.effect).toBeGreaterThan(0);
    expect(after.music - before.music).toBe(0);

    await pauseToStart(game);
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await settingSwitch(page, "Music").click();
    await expect(settingSwitch(page, "Music")).toHaveAttribute("aria-checked", "true");
    await expectMusicStarts(page, startFrame);
  });

  test("AV_13_Effects", async ({ page }, testInfo) => {
    await installAudioProbe(page);
    const game = await Game.open(page, testInfo);
    await setSwitch(page, "Sound effects", false);

    await game.play();
    const before = await voices(page);
    await game.tap(fittingRing(game.state));
    const after = await voicesNow(page);
    expect(after.effect - before.effect).toBe(0);
    await expectMusicStarts(page, () => game.frame());
  });

  test("AV_13_Mute", async ({ page }, testInfo) => {
    await installAudioProbe(page);
    const game = await Game.open(page, testInfo);
    await setSwitch(page, "Music", false);
    await game.play();
    await game.tap(fittingRing(game.state));
    expect((await master(page)).gain).toBeGreaterThan(0);

    const mute = page.getByRole("button", { name: "Mute" });
    await mute.click();
    // Read once right after the click: the silence is immediate, not polled.
    expect((await readNow(page)).gain).toBe(0);
    await expect(mute).toHaveAttribute("aria-pressed", "true", { timeout: 2_000 });
    await mute.click();
    expect((await readNow(page)).gain).toBeGreaterThan(0);
    await expect(mute).toHaveAttribute("aria-pressed", "false", { timeout: 2_000 });

    await game.pause();
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await expect(settingSwitch(page, "Music")).toHaveAttribute("aria-checked", "false");
    await expect(settingSwitch(page, "Sound effects")).toHaveAttribute("aria-checked", "true");
  });
});
