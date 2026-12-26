// A comic in the app as it is published: from the file to the page, how it fits, a bookmark, and again without a connection (docs/SPEC.md AC-59).
import { makePage, packTar, packZip, readPackedComic, type Rgb } from "@app/samples";
import { pick } from "../support/given-files.ts";
import {
  closeSheets,
  passFirstRunByHand,
  readerOf,
  shelfOf,
  tapAt,
  waitUntilTapsCount,
} from "../support/open-book.ts";
import { expect, test } from "../support/test.ts";
import { waitUntilKept } from "./versions.ts";

const COLOURS: readonly Rgb[] = [
  [200, 60, 60],
  [60, 110, 200],
];
/** Three pages that are higher than a window which is as wide as they are. */
const PAGES = new Map([
  ...["1", "2", "3"].map(
    (name) => [`${name}.png`, makePage({ width: 60, height: 180, colours: COLOURS })] as const,
  ),
  [
    "ComicInfo.xml",
    new TextEncoder().encode("<ComicInfo><Title>The lighthouse</Title></ComicInfo>"),
  ],
]);

for (const [name, file] of [
  ["a.cbz", packZip(PAGES)],
  ["b.cbt", packTar(PAGES)],
  // These hold the same pages. A worker unpacks them, as plain JavaScript under the policy of the app.
  ["c.cbr", readPackedComic("solid")],
  ["d.cb7", readPackedComic("seven")],
] as const) {
  test(`${name} opens, turns, keeps its page, and is there without a connection`, async ({
    page,
    context,
  }) => {
    await page.goto("/");
    await passFirstRunByHand(page);
    await waitUntilKept(page);
    await pick(page, [{ name, mimeType: "", buffer: Buffer.from(file) }]);
    await shelfOf(page).getByRole("button", { name: "The lighthouse" }).first().click();
    await waitUntilTapsCount(page);
    const reader = readerOf(page);
    await expect(reader.getByAltText("1 / 3", { exact: true })).toBeInViewport();
    await expect(reader).toContainText("Page 1 of 3");
    await page.keyboard.press("ArrowRight");
    await expect(reader).toContainText("Pages 2–3 of 3");

    // As wide as the window, a turn shows the rest of the page before the next one comes.
    await tapAt(page, 0.5);
    await reader.getByRole("button", { name: "Pages", exact: true }).click();
    await page.getByRole("button", { name: "Full width" }).click();
    await closeSheets(page);
    await page.keyboard.press("ArrowRight");
    await expect(reader).toContainText("Pages 2–3 of 3");
    await waitUntilKept(page);

    await context.setOffline(true);
    await page.reload();
    await expect(readerOf(page)).toContainText("Pages 2–3 of 3");
    await expect(readerOf(page).getByAltText("2 / 3", { exact: true })).toBeInViewport();
  });
}
