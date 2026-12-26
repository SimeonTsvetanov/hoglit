// How sharp a page is: one that can be drawn in any size has a point for every pixel of the screen, however large it is seen.
import type { Page } from "@playwright/test";
import { makePdf } from "@app/samples";
import { expect, test } from "../../support/test.ts";
import { openComic, seenOn } from "./comics.ts";

const sharpness = (page: Page): Promise<number> =>
  page.evaluate(() => window.fixedPages.sharpness());

const PDF = Buffer.from(makePdf({ pages: [["The sea was calm."]] })).toString("base64");

for (const [shape, viewport] of [
  ["high", { width: 300, height: 900 }],
  ["wide", { width: 900, height: 300 }],
] as const) {
  test.describe(`in a ${shape} window`, () => {
    test.use({ viewport });

    test("a page that is seen larger is drawn again", async ({ page }) => {
      await page.goto("/fixed/");
      const given = { comic: PDF, isPdf: true };
      expect(await page.evaluate((one) => window.fixedPages.open(one), given)).toBeUndefined();
      expect(await sharpness(page)).toBeCloseTo(1, 1);

      await page.evaluate(() => window.fixedPages.wear({ fit: "width" }));
      await expect.poll(async () => (await seenOn(page))[0]?.width).toBe(viewport.width);
      await expect.poll(() => sharpness(page)).toBeGreaterThan(0.97);

      await page.mouse.move(150, 150);
      await page.keyboard.down("Control");
      await page.mouse.wheel(0, -100);
      await page.keyboard.up("Control");
      await expect
        .poll(async () => (await seenOn(page))[0]?.width)
        .toBeGreaterThan(viewport.width * 1.4);
      await expect.poll(() => sharpness(page)).toBeGreaterThan(0.97);
    });
  });
}

test("the picture of a comic has the points that it has", async ({ page }) => {
  await openComic(page, { size: { width: 60, height: 90 } });
  for (const fit of ["page", "width"] as const) {
    await page.evaluate((one) => window.fixedPages.wear({ fit: one }), fit);
    const width = (await seenOn(page))[0]?.width ?? 0;
    expect(width).toBeGreaterThan(300);
    expect(await sharpness(page)).toBeCloseTo(60 / width, 2);
  }
});
