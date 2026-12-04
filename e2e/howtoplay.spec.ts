import { expect, type Page, test } from "@playwright/test";
import { howToPlayPages } from "../src/app/screens/howtoplay.ts";
import { fittingRing, Game } from "./harness.ts";
import { litShare } from "./pixels.ts";

/** The page of "How to play" on show. */
function shownPage(page: Page) {
  return page.getByTestId("howto-page").filter({ visible: true });
}

/** The shown page has `topic` and a drawn picture. */
async function expectPage(page: Page, topic: string): Promise<void> {
  await expect(shownPage(page)).toHaveCount(1);
  await expect(shownPage(page)).toHaveAttribute("data-topic", topic);
  const share = await litShare(shownPage(page).locator("canvas"));
  expect(share, `picture of ${topic}`).toBeGreaterThan(0.01);
}

/** Opens "How to play" on page 1: the sentence first, then the page's other lines in order. */
async function expectHowToPlay(page: Page): Promise<void> {
  const [sentence = "", ...lines] = howToPlayPages()[0]?.lines ?? [];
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
  test("UI_07 @webkit", async ({ page }, testInfo) => {
    await Game.open(page, testInfo);
    const topics = howToPlayPages().map((p) => p.topic);
    expect(topics).toHaveLength(8);
    const start = page.getByRole("button", { name: "Play", exact: true });
    const next = page.getByRole("button", { name: "Next", exact: true });
    const done = page.getByRole("button", { name: "Done", exact: true });
    const back = page.getByRole("button", { name: "Back", exact: true });

    await page.getByRole("button", { name: "How to play" }).click();
    await expect(shownPage(page).getByTestId("position-sentence")).toBeVisible();
    for (const [i, topic] of topics.entries()) {
      await expectPage(page, topic);
      if (i < topics.length - 1) {
        await expect(done).toHaveCount(0);
        await next.click();
      } else {
        await expect(next).toHaveCount(0);
        await expect(done).toBeVisible();
      }
    }

    await back.click();
    await expectPage(page, topics[topics.length - 2] ?? "");
    await next.click();
    await expectPage(page, topics[topics.length - 1] ?? "");
    await done.click();
    await expect(start).toBeVisible();
    await expect(page.getByTestId("howto-page")).toHaveCount(0);

    await page.getByRole("button", { name: "How to play" }).click();
    await expectPage(page, topics[0] ?? "");
    await back.click();
    await expect(start).toBeVisible();
    await expect(page.getByTestId("howto-page")).toHaveCount(0);
  });
});
