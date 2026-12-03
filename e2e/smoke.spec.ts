import { expect, test } from "@playwright/test";

test("scaffold page loads @webkit", async ({ page }) => {
  await page.goto("./");
  await expect(page).toHaveTitle("Neon Pounce");
});
