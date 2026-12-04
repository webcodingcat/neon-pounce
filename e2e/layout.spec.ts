import { expect, test } from "@playwright/test";

interface ViewportCase {
  name: string;
  viewport?: { width: number; height: number };
}

const viewports: ViewportCase[] = [
  { name: "device viewport" },
  { name: "360x640", viewport: { width: 360, height: 640 } },
];

test.describe("Layout", () => {
  test.describe("UI_05 @webkit", () => {
    for (const vc of viewports) {
      test.describe(() => {
        if (vc.viewport) test.use({ viewport: vc.viewport });

        test(vc.name, async ({ page }) => {
          await page.goto("./");
          const canvas = page.locator("canvas");
          await expect(canvas).toBeVisible({ timeout: 5_000 });

          await expect
            .poll(
              () =>
                page.evaluate(() => {
                  const root = document.documentElement;
                  const rect = document.querySelector("canvas")?.getBoundingClientRect();
                  return {
                    noHorizontalScroll: root.scrollWidth <= root.clientWidth,
                    noVerticalScroll: root.scrollHeight <= root.clientHeight,
                    scale: window.visualViewport?.scale ?? null,
                    canvasHasSize: !!rect && rect.width > 0 && rect.height > 0,
                    canvasInside:
                      !!rect &&
                      rect.left >= 0 &&
                      rect.top >= 0 &&
                      rect.right <= window.innerWidth &&
                      rect.bottom <= window.innerHeight,
                  };
                }),
              { timeout: 5_000 },
            )
            .toEqual({
              noHorizontalScroll: true,
              noVerticalScroll: true,
              scale: 1,
              canvasHasSize: true,
              canvasInside: true,
            });
        });
      });
    }
  });
});
