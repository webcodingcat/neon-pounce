import { expect, test } from "@playwright/test";
import { TUNING } from "../src/core/index.ts";
import { fittingRing, Game, type Move, plan, twoConsecutiveClears } from "./harness.ts";

// The plans depend only on the fixed seed, so each worker computes them once.
let clearsPlan: Move[] | null = null;
function planTwoClears(game: Game): Move[] {
  clearsPlan ??= plan(game.state, twoConsecutiveClears);
  return clearsPlan;
}

async function expectGameOver(game: Game, best: number): Promise<void> {
  const s = game.state;
  const page = game.page;
  await expect(page.getByTestId("final-score")).toHaveText(String(s.score));
  await expect(page.getByTestId("best")).toHaveText(String(best));
  await expect(page.getByTestId("final-level")).toHaveText(String(s.level));
  await expect(page.getByTestId("final-single-colour")).toHaveText(String(s.singleColourRings));
  await expect(page.getByTestId("final-combo")).toHaveText(String(s.longestCombo));
}

test.describe("Game", () => {
  test("MOVE_11 @desktop", async ({ page }, testInfo) => {
    const game = await Game.open(page, testInfo);
    await game.play();

    await game.tap(fittingRing(game.state));
    expect(game.events.some((e) => e.type === "placed")).toBe(true);
    await expect(page.getByTestId("score")).toHaveText(String(game.state.score));
    expect(game.state.score).toBeGreaterThan(0);

    const before = game.state.discards;
    await game.swipe();
    await expect(page.getByTestId("discards")).toHaveText(String(before - 1));
  });

  test("UI_01", async ({ page }, testInfo) => {
    const game = await Game.open(page, testInfo);
    await game.play();
    await game.expectHud();

    // Placements up to two consecutive clears; the HUD is checked after every move.
    await game.run(planTwoClears(game));
    expect(game.state.combo).toBeGreaterThanOrEqual(2);

    // Placements up to a level-up.
    if (game.state.level < 2) {
      await game.run(plan(game.state, (n) => n.state.level >= 2, { swipes: false }));
    }
    expect(game.events.some((e) => e.type === "levelUp")).toBe(true);

    // Discards until the stock is empty, then a give-up.
    while (game.state.discards > 0) await game.swipe();
    expect(game.events.some((e) => e.type === "discarded")).toBe(true);
    const events = await game.swipe();
    expect(events.some((e) => e.type === "gaveUp")).toBe(true);
  });

  test("UI_02", async ({ page }, testInfo) => {
    const game = await Game.open(page, testInfo);
    await game.play();
    await game.run(planTwoClears(game));
    await game.swipeToGameOver();
    await expectGameOver(game, game.state.score);

    await game.again();
    // At once: no frame has run yet.
    await expect(page.getByTestId("score")).toHaveText("0");
    await expect(page.getByTestId("lives")).toHaveText(String(TUNING.lives));
    await expect(page.getByTestId("discards")).toHaveText(String(TUNING.discardsStart));
  });

  test("SCORE_04", async ({ page }, testInfo) => {
    const game = await Game.open(page, testInfo);
    await game.play();
    for (let i = 0; i < 3; i++) await game.tap(fittingRing(game.state));
    await game.swipeToGameOver();
    const best = game.state.score;
    expect(best).toBeGreaterThan(0);
    await expect(page.getByTestId("best")).toHaveText(String(best));

    await game.menu();
    await expect(page.getByTestId("best")).toHaveText(String(best));

    await game.reload();
    await expect(page.getByTestId("best")).toHaveText(String(best));

    // A later game with fewer points keeps the best.
    await game.play();
    await game.swipeToGameOver();
    expect(game.state.score).toBeLessThan(best);
    await expect(page.getByTestId("best")).toHaveText(String(best));
    await game.menu();
    await expect(page.getByTestId("best")).toHaveText(String(best));
  });
});
