// A file from the desktop on the app as it ships. No screen takes files yet, and no drop may open one in place of the app,
// also not over a screen that lies on others.
import { writeFileSync } from "node:fs";
import { dropFromOutside } from "../support/outside-drag.ts";
import { expect, test } from "../support/test.ts";

for (const [where, address] of [
  ["the shelf", "/#main.shelf"],
  ["the settings, over the shelf", "/#main.shelf/main.settings"],
] as const) {
  test(`a file dropped on ${where} opens nothing`, async ({ page }, testInfo) => {
    const book = testInfo.outputPath("walden.epub");
    writeFileSync(book, "I went to the woods");
    await page.goto(address);
    const heading = page.locator("h1").last();
    await expect(heading).toBeVisible();
    const before = page.url();

    const kept = await page.evaluateHandle(() => {
      const seen = new Set<boolean>();
      window.addEventListener("dragover", ({ defaultPrevented }) => seen.add(defaultPrevented));
      return seen;
    });
    await dropFromOutside(page, { paths: [book] }, page.locator("body"));
    expect(await kept.evaluate((seen) => [...seen])).toEqual([true]);
    expect(page.context().pages()).toHaveLength(1);
    expect(page.url()).toBe(before);
    await expect(heading).toBeVisible();
  });
}
