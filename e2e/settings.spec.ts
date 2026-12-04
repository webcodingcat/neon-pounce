import { expect, type Page, test } from "@playwright/test";
import { PALETTES, type PaletteId } from "../src/app/render/palettes.ts";
import { FRAME_MS, fittingRing, Game } from "./harness.ts";
import { centreSegmentRgb, expectedRgb, expectRgbClose } from "./pixels.ts";

const SETTINGS_KEY = "neon-pounce:settings";
const NAMES = ["Arcade", "Candy", "Signal"] as const;
const SWITCHES = ["Music", "Sound effects"] as const;
/** Fake time after an input before a colour is read (E11). */
const SETTLE_MS = 300;

function paletteButton(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

function settingSwitch(page: Page, name: (typeof SWITCHES)[number]) {
  return page.getByRole("switch", { name, exact: true });
}

function back(page: Page) {
  return page.getByRole("button", { name: "Back", exact: true });
}

/** Opens "Settings" from the start or pause screen. */
async function openSettings(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Settings", exact: true }).click();
}

/** The three palettes are offered and only `chosen` is pressed. */
async function expectPalettes(page: Page, chosen: (typeof NAMES)[number]): Promise<void> {
  for (const name of NAMES) {
    await expect(paletteButton(page, name)).toBeVisible();
    await expect(paletteButton(page, name)).toHaveAttribute(
      "aria-pressed",
      name === chosen ? "true" : "false",
    );
  }
}

/** Both switches are shown with the given states. */
async function expectSwitches(page: Page, music: boolean, effects: boolean): Promise<void> {
  await expect(settingSwitch(page, "Music")).toBeVisible();
  await expect(settingSwitch(page, "Music")).toHaveAttribute("aria-checked", String(music));
  await expect(settingSwitch(page, "Sound effects")).toBeVisible();
  await expect(settingSwitch(page, "Sound effects")).toHaveAttribute(
    "aria-checked",
    String(effects),
  );
}

/** Starts a game and checks the centre segment against the palette. */
async function expectCentreIn(game: Game, palette: PaletteId): Promise<void> {
  await game.play();
  for (let ms = 0; ms < SETTLE_MS; ms += FRAME_MS) await game.frame();
  const piece = game.state.current;
  if (piece.kind !== "segment") throw new Error(`first piece is a ${piece.kind}`);
  const hex = PALETTES[palette][piece.colour];
  if (!hex) throw new Error(`no colour ${piece.colour} in ${palette}`);
  const rgb = await centreSegmentRgb(game.page, game.boardLayout(), piece.position);
  expectRgbClose(rgb, expectedRgb(hex), `centre segment in ${palette}`);
}

/** Ends the running game and returns to the start screen. */
async function backToStart(game: Game): Promise<void> {
  await game.swipeToGameOver();
  await game.menu();
  await expect(game.page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
}

async function storedSettings(page: Page): Promise<unknown> {
  const raw = await page.evaluate((key) => localStorage.getItem(key), SETTINGS_KEY);
  return raw === null ? null : JSON.parse(raw);
}

test.describe("Settings", () => {
  test("AV_10 @webkit", async ({ page }, testInfo) => {
    const game = await Game.open(page, testInfo);

    await openSettings(page);
    await expectPalettes(page, "Arcade");
    await back(page).click();
    await expectCentreIn(game, "arcade");
    await backToStart(game);

    await openSettings(page);
    await expectPalettes(page, "Arcade");
    await paletteButton(page, "Candy").click();
    await expect(paletteButton(page, "Candy")).toHaveAttribute("aria-pressed", "true");
    await expect(paletteButton(page, "Arcade")).toHaveAttribute("aria-pressed", "false");
    await expect
      .poll(() => storedSettings(page), { timeout: 2_000 })
      .toEqual({ format: 1, muted: expect.any(Boolean), palette: "candy" });
    await back(page).click();
    await expectCentreIn(game, "candy");
    await backToStart(game);

    await game.reload();
    await openSettings(page);
    await expectPalettes(page, "Candy");
    await back(page).click();
    await expectCentreIn(game, "candy");
  });

  test("AV_12 @webkit", async ({ page }, testInfo) => {
    const game = await Game.open(page, testInfo);
    const play = page.getByRole("button", { name: "Play", exact: true });

    await openSettings(page);
    await expectPalettes(page, "Arcade");
    await expectSwitches(page, true, true);
    await back(page).click();
    await expect(play).toBeVisible();
    await expect(settingSwitch(page, "Music")).toHaveCount(0);

    await game.play();
    await game.tap(fittingRing(game.state));
    await game.pause();
    await openSettings(page);
    await expectPalettes(page, "Arcade");
    await expectSwitches(page, true, true);
    await expect(page.locator("#board-canvas")).toBeHidden();
    await back(page).click();
    await expect(game.pausedHeading()).toBeVisible();
    await expect(settingSwitch(page, "Music")).toHaveCount(0);
    await expect(page.locator("#board-canvas")).toBeHidden();
  });

  test("AV_13_Remembered @webkit", async ({ page }, testInfo) => {
    const game = await Game.open(page, testInfo);
    const mute = page.getByRole("button", { name: "Mute" });
    await expect(mute).toHaveAttribute("aria-pressed", "false", { timeout: 2_000 });

    await openSettings(page);
    await expectSwitches(page, true, true);
    await settingSwitch(page, "Music").click();
    await settingSwitch(page, "Sound effects").click();
    await expectSwitches(page, false, false);
    await expect
      .poll(() => storedSettings(page), { timeout: 2_000 })
      .toEqual({ format: 1, muted: false, music: false, effects: false });
    await back(page).click();
    await expect(mute).toHaveAttribute("aria-pressed", "false");

    await game.reload();
    await expect(mute).toHaveAttribute("aria-pressed", "false", { timeout: 5_000 });
    await openSettings(page);
    await expectSwitches(page, false, false);
    await back(page).click();
    await expect(mute).toHaveAttribute("aria-pressed", "false");
  });

  test("AV_06_Switch @webkit", async ({ page }, testInfo) => {
    const game = await Game.open(page, testInfo);
    const reduced = page.getByRole("switch", { name: "Reduced effects", exact: true });

    await openSettings(page);
    await expect(reduced).toBeVisible();
    await expect(reduced).toHaveAttribute("aria-checked", "false");
    await reduced.click();
    await expect(reduced).toHaveAttribute("aria-checked", "true");
    await expect
      .poll(() => storedSettings(page), { timeout: 2_000 })
      .toMatchObject({ reducedEffects: true });
    await back(page).click();

    await game.reload();
    await openSettings(page);
    await expect(reduced).toBeVisible();
    await expect(reduced).toHaveAttribute("aria-checked", "true");
  });
});
