import { expect, type Page, test } from "@playwright/test";
import { PALETTES, type PaletteId } from "../src/app/render/palettes.ts";
import { FRAME_MS, Game } from "./harness.ts";
import { centreSegmentRgb, expectedRgb, expectRgbClose } from "./pixels.ts";

const SETTINGS_KEY = "neon-pounce:settings";
const NAMES = ["Arcade", "Candy", "Signal"] as const;
/** Fake time after an input before a colour is read (E11). */
const SETTLE_MS = 300;

function paletteButton(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

/** Opens "Colours" from the start screen; the three palettes are offered and only `chosen` is pressed. */
async function openColours(page: Page, chosen: (typeof NAMES)[number]): Promise<void> {
  await page.getByRole("button", { name: "Colours", exact: true }).click();
  for (const name of NAMES) {
    await expect(paletteButton(page, name)).toBeVisible();
    await expect(paletteButton(page, name)).toHaveAttribute(
      "aria-pressed",
      name === chosen ? "true" : "false",
    );
  }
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

test.describe("Colours", () => {
  test("AV_10 @webkit", async ({ page }, testInfo) => {
    const game = await Game.open(page, testInfo);

    await openColours(page, "Arcade");
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await expectCentreIn(game, "arcade");
    await backToStart(game);

    await openColours(page, "Arcade");
    await paletteButton(page, "Candy").click();
    await expect(paletteButton(page, "Candy")).toHaveAttribute("aria-pressed", "true");
    await expect(paletteButton(page, "Arcade")).toHaveAttribute("aria-pressed", "false");
    await expect
      .poll(() => storedSettings(page), { timeout: 2_000 })
      .toEqual({ format: 1, muted: expect.any(Boolean), palette: "candy" });
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await expectCentreIn(game, "candy");
    await backToStart(game);

    await game.reload();
    await openColours(page, "Candy");
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await expectCentreIn(game, "candy");
  });
});
