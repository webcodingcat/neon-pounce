import { expect, type Page, test } from "@playwright/test";
import { howToPlayText } from "../src/app/screens/howtoplay.ts";
import { fittingRing, Game } from "./harness.ts";

/** Opens "How to play" and checks: the sentence first, then its lines in order. */
async function expectHowToPlay(page: Page): Promise<void> {
  const { sentence, lines } = howToPlayText();
  await page.getByRole("button", { name: "How to play" }).click();
  await expect(page.getByTestId("position-sentence")).toHaveText(sentence);
  // The text of the view: the closest ancestor of the sentence holding "Back".
  const text = await page.getByTestId("position-sentence").evaluate((el) => {
    let node: Element | null = el;
    while (node && ![...node.querySelectorAll("button")].some((b) => b.textContent === "Back")) {
      node = node.parentElement;
    }
    return (node?.textContent ?? "").replace(/\s+/g, " ").trim();
  });
  const flat = (s: string) => s.replace(/\s+/g, " ").trim();
  expect(text.startsWith(flat(sentence))).toBe(true);
  let from = flat(sentence).length;
  for (const line of lines) {
    const at = text.indexOf(flat(line), from);
    expect(at, line).toBeGreaterThanOrEqual(from);
    from = at + flat(line).length;
  }
}

test.describe("HowToPlay", () => {
  test("UI_03 @webkit", async ({ page }, testInfo) => {
    const game = await Game.open(page, testInfo);

    await expectHowToPlay(page);
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
    await expect(page.getByTestId("position-sentence")).toHaveCount(0);

    await game.play();
    await game.tap(fittingRing(game.state));
    await game.pause();
    await expectHowToPlay(page);
    await page.getByRole("button", { name: "Back" }).click();
    await expect(game.pausedHeading()).toBeVisible();
    await expect(page.getByTestId("position-sentence")).toHaveCount(0);
    await expect(page.locator("#board-canvas")).toBeHidden();
  });
});
