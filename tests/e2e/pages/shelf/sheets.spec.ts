// The sheets of the shelf before the checks of the screen matrix, which itself opens them without a book.
import { LOOKS } from "../../../../app/src/shell/look/index.ts";
import { setTextSize, SMALLEST_WINDOW } from "../../matrix/open-screen.ts";
import { runChecks } from "../../matrix/run-checks.ts";
import { DRAWING_CHECKS, loadBrowserChecks, SCREEN_CHECKS } from "../../matrix/screen-checks.ts";
import { expect, test } from "../../support/test.ts";
import { setWindow, TEST_WINDOWS } from "../../support/windows.ts";
import { type BookToPut, fillShelf } from "./shelf.ts";

const LONG_TITLE =
  "Необикновените приключения на един беден, но много любопитен таралеж из градините на стария град";

const BOOKS: readonly BookToPut[] = [LONG_TITLE, "Под игото", "Франкенщайн"].map(
  (title, index) => ({ id: `b${String(index)}`, title, authors: ["Алеко Константинов"] }),
);

/** The four sheets, and that of a book with its three plates. All but the goal are of a book, or full of them. */
const SHEETS = ["book", "finished-book", "pick-book", "wishes", "year-goal"] as const;

/** The least room, two pages with a hinge between them, and the most room. */
const WINDOWS = TEST_WINDOWS.filter(({ name }) =>
  ["smallest phone", "open Fold", "monitor"].includes(name),
);

test.describe("a sheet of the shelf", () => {
  test.use({ locale: "bg", contextOptions: { reducedMotion: "reduce" } });
  for (const name of SHEETS) {
    for (const look of LOOKS) {
      test(`${name}, ${look}`, async ({ page }) => {
        test.setTimeout(90_000); // because every text is compared with the picture behind it, in three windows
        const shelf = await fillShelf(page, BOOKS);
        for (const { id } of BOOKS) {
          const ribbon = shelf.locator(`[data-book="${id}"] .library-wish`);
          await ribbon.press("Enter");
          await expect(ribbon).toHaveAttribute("aria-pressed", "true");
        }
        await page.evaluate((one) => (document.documentElement.dataset["look"] = one), look);
        await page.evaluate((one) => {
          window.shelfPage.openSheet(`sheet.${one}`, "b0");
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
