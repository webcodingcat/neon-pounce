import { expect, type Page, test } from "@playwright/test";
import { installAudioProbe, type MasterReading, readMaster } from "./audio-probe.ts";
import { fittingRing, Game } from "./harness.ts";

const SETTINGS_KEY = "neon-pounce:settings";
/** Deadline for the master to appear after the first tap on the board. */
const MASTER_DEADLINE_MS = 3_000;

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
});
