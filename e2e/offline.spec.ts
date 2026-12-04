import { expect, test } from "@playwright/test";
import { fittingRing, Game } from "./harness.ts";

test.describe("Offline", () => {
  test("PWA_01 @webkit", async ({ page, context }, testInfo) => {
    const game = await Game.open(page, testInfo);
    await game.waitForServiceWorker();

    await context.setOffline(true);
    await game.reload();
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();

    await game.play();
    const events = await game.tap(fittingRing(game.state));
    expect(events.some((e) => e.type === "placed")).toBe(true);
  });
});
