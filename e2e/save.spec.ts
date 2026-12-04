import { expect, test } from "@playwright/test";
import { FRAME_MS, fittingRing, Game } from "./harness.ts";

/** Places a few pieces so the current piece has a running timer. */
async function someMoves(game: Game): Promise<void> {
  for (let i = 0; i < 3; i++) await game.tap(fittingRing(game.state));
  await game.frame();
  await game.frame();
  expect(game.state.timerMs).not.toBeNull();
}

/** Runs the clock on for 2 s in frames; the save and the mirror keep the timer. */
async function expectTimerStopped(game: Game): Promise<void> {
  const before = (await game.readSave())?.timerMs;
  expect(before).toEqual(game.state.timerMs);
  for (let ms = 0; ms < 2_000; ms += FRAME_MS) await game.frame();
  expect(game.state.timerMs).toBe(before);
  await game.expectSaved();
}

/** A tap on a fitting ring places the piece exactly as in the mirror. */
async function expectPlaying(game: Game): Promise<void> {
  const events = await game.tap(fittingRing(game.state));
  expect(events.some((e) => e.type === "placed" || e.type === "cleaned")).toBe(true);
  await game.expectSaved();
}

test.describe("Save", () => {
  test("SAVE_01 @webkit", async ({ page }, testInfo) => {
    const game = await Game.open(page, testInfo);
    await game.play();
    await someMoves(game);

    await game.pause();
    await expect(page.locator("#board-canvas")).toBeHidden();
    expect(game.state.status).toBe("paused");
    await game.expectSaved();
    await expectTimerStopped(game);

    await game.resume();
    await expect(page.locator("#board-canvas")).toBeVisible();
    const left = game.state.timerMs ?? 0;
    for (let i = 0; i < 5; i++) await game.frame();
    expect(game.state.timerMs).toBe(left - 5 * FRAME_MS);
    // The save shows the page's timer after these frames.
    await game.pause();
    await game.expectSaved();
    await game.resume();

    await expectPlaying(game);
  });

  test("SAVE_02 @webkit", async ({ page }, testInfo) => {
    const game = await Game.open(page, testInfo);
    await game.play();
    await someMoves(game);

    await game.hide();
    await expect(page.locator("#board-canvas")).toBeHidden();
    expect(game.state.status).toBe("paused");
    await game.expectSaved();

    await game.show();
    await expect(game.pausedHeading()).toBeVisible();
    await expect(page.locator("#board-canvas")).toBeHidden();
    await expectTimerStopped(game);
    await expect(game.pausedHeading()).toBeVisible();

    await game.resume();
    await expect(page.locator("#board-canvas")).toBeVisible();
    await expectPlaying(game);
  });

  test("SAVE_03_Reload @webkit", async ({ page }, testInfo) => {
    const game = await Game.open(page, testInfo);
    await game.play();
    await someMoves(game);

    await game.reload();
    await expect(page.locator("#board-canvas")).toBeHidden();
    expect(game.state.status).toBe("paused");
    expect(await game.readSave()).toEqual(game.state);
    await game.expectHud();

    await game.resume();
    for (let i = 0; i < 3; i++) await game.frame();
    await expectPlaying(game);
  });

  test("SAVE_03_Discard @webkit", async ({ page }, testInfo) => {
    const game = await Game.open(page, testInfo, { discardable: true });
    await game.play();
    await someMoves(game);

    await game.discardAndReopen();
    await expect(game.page.locator("#board-canvas")).toBeHidden();
    expect(game.state.status).toBe("paused");
    expect(await game.readSave()).toEqual(game.state);
    await game.expectHud();

    await game.resume();
    for (let i = 0; i < 3; i++) await game.frame();
    await expectPlaying(game);
  });
});
