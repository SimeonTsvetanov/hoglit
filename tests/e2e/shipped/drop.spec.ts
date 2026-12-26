// A file from the desktop on the app as it ships. The shelf takes it, and no drop may open one in place of the app, also not
// over a screen that lies on others.
import { writeFileSync } from "node:fs";
import { answersOn } from "../support/given-files.ts";
import { shelfOf } from "../support/open-book.ts";
import { dropFromOutside } from "../support/outside-drag.ts";
import { expect, test } from "../support/test.ts";

for (const [where, address] of [
  ["the shelf", "/#main.shelf"],
  ["the settings, over the shelf", "/#main.shelf/main.settings"],
] as const) {
  test(`a file dropped on ${where} is answered on the shelf, and not opened in place of the app`, async ({
    page,
  }, testInfo) => {
    const book = testInfo.outputPath("walden.epub");
    writeFileSync(book, "\0I went to the woods"); // no book, whatever its name says
    await page.goto(address);
    await expect(page.locator("h1").last()).toBeVisible();

    const kept = await page.evaluateHandle(() => {
      const seen = new Set<boolean>();
      window.addEventListener("dragover", ({ defaultPrevented }) => seen.add(defaultPrevented));
      return seen;
    });
    await dropFromOutside(page, { paths: [book] }, page.locator("body"));
    expect(await kept.evaluate((seen) => [...seen])).toEqual([true]);
    expect(page.context().pages()).toHaveLength(1);
    await expect(answersOn(shelfOf(page))).toHaveCount(1);
    await expect(shelfOf(page).locator("[data-book]")).toHaveCount(0);
  });
}
