// The sheets of the shelf before the checks of the screen matrix, which itself opens them without a book.
import type { Page } from "@playwright/test";
import { LOOKS } from "../../../../app/src/shell/look/index.ts";
import { setTextSize, SMALLEST_WINDOW } from "../../matrix/open-screen.ts";
import { runChecks } from "../../matrix/run-checks.ts";
import { DRAWING_CHECKS, loadBrowserChecks, SCREEN_CHECKS } from "../../matrix/screen-checks.ts";
import { expect, test } from "../../support/test.ts";
import { setWindow, TEST_WINDOWS } from "../../support/windows.ts";
import { type BookToPut, fillShelf, openShelf } from "./shelf.ts";

const LONG_TITLE =
  "Необикновените приключения на един беден, но много любопитен таралеж из градините на стария град";

const BOOKS: readonly BookToPut[] = [LONG_TITLE, "Под игото", "Франкенщайн"].map(
  (title, index) => ({ id: `b${String(index)}`, title, authors: ["Алеко Константинов"] }),
);

/** The sheets of the shelf, and that of a book with its three plates. All but the goal are of a book, or full of them. */
const SHEETS = [
  "book",
  "finished-book",
  "pick-book",
  "wishes",
  "year-goal",
  "choose-own-shelf",
  "own-shelf",
  "fill-own-shelf",
] as const;

/** The least room, two pages with a hinge between them, and the most room. */
const WINDOWS = TEST_WINDOWS.filter(({ name }) =>
  ["smallest phone", "open Fold", "monitor"].includes(name),
);

/** All books are wanted, so that the wishes are full. */
async function wantAll(page: Page): Promise<void> {
  const shelf = await fillShelf(page, BOOKS);
  for (const { id } of BOOKS) {
    const ribbon = shelf.locator(`[data-book="${id}"] .library-wish`);
    await ribbon.press("Enter");
    await expect(ribbon).toHaveAttribute("aria-pressed", "true");
  }
}

/** A full shelf of the reader, one with a long name, and an empty one. */
async function putOnOwnShelves(page: Page): Promise<void> {
  await openShelf(page);
  await page.evaluate(async () => {
    await window.shelfPage.putOwnShelf("s0", "За морето", ["b0", "b1", "b2"]);
    await window.shelfPage.putOwnShelf("s1", "Книги за дългите зимни вечери у баба", ["b0"]);
    await window.shelfPage.putOwnShelf("s2", "Празен", []);
  });
  await fillShelf(page, BOOKS);
}

test.describe("a sheet of the shelf", () => {
  test.use({ locale: "bg", contextOptions: { reducedMotion: "reduce" } });
  for (const name of SHEETS) {
    for (const look of LOOKS) {
      test(`${name}, ${look}`, async ({ page }) => {
        test.setTimeout(90_000); // because every text is compared with the picture behind it, in three windows
        await (name.endsWith("own-shelf") ? putOnOwnShelves(page) : wantAll(page));
        await page.evaluate((one) => (document.documentElement.dataset["look"] = one), look);
        await page.evaluate((one) => {
          const isOfShelf = one === "own-shelf" || one === "fill-own-shelf";
          window.shelfPage.openSheet(`sheet.${one}`, isOfShelf ? "s0" : "b0");
        }, name);
        const sheet = page.locator(`[data-screen="sheet.${name}"]`);
        await expect(sheet.getByRole("heading").first()).toBeVisible();
        await loadBrowserChecks(page);
        for (const window of WINDOWS) {
          await setWindow(page, window.shape);
          for (const size of window.shape === SMALLEST_WINDOW.shape ? [100, 200] : [115]) {
            await setTextSize(page, size);
            await runChecks(DRAWING_CHECKS, sheet, `${window.name}, text at ${String(size)} %`);
          }
        }
        await setTextSize(page, 100);
        await runChecks(SCREEN_CHECKS, sheet, "in use");
      });
    }
  }
});
