import { expect, test } from "@playwright/test";
import { fittingRing, Game } from "./harness.ts";

const BEST_KEY = "neon-pounce:best";
const NO_BEST = "—";

test.describe("Pause", () => {
  test("UI_06 @webkit", async ({ page }, testInfo) => {
    const game = await Game.open(page, testInfo);
    await expect(page.getByTestId("best")).toHaveText(NO_BEST);

    await game.play();
    await game.tap(fittingRing(game.state));
    expect(game.state.score).toBeGreaterThan(0);
    await game.pause();
    await game.expectSaved();

    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
    await expect(game.pausedHeading()).toHaveCount(0);
    await expect(page.getByText("GAME OVER")).toHaveCount(0);
    await expect(page.getByTestId("final-score")).toHaveCount(0);
    await expect.poll(() => game.readSave(), { timeout: 2_000 }).toBeNull();
    await expect(page.getByTestId("best")).toHaveText(NO_BEST);
    expect(await page.evaluate((key) => localStorage.getItem(key), BEST_KEY)).toBeNull();

    await game.play();
    await game.expectHud();
    await game.expectSaved();
  });
});
