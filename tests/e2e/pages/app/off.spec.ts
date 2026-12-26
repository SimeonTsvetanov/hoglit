// The app with one module off: AC-24 of docs/SPEC.md. The list comes from MODULES, so a new module joins by itself.
import { MODULES } from "../../../../app/src/modules.ts";
import { goToScreen } from "../../support/go-to-screen.ts";
import {
  passFirstRunByHand,
  shelfOf,
  turnPage,
  waitUntilTapsCount,
} from "../../support/open-book.ts";
import { openFromMenu } from "../../support/open-from-menu.ts";
import { expect, test } from "../../support/test.ts";

for (const { id, switchedOff } of MODULES) {
  if (switchedOff === "never") continue;
  test(`without ${id} the shelf and Settings still open, and nothing of it is drawn`, async ({
    page,
  }) => {
    await page.goto(`/app/?off=${id}`);
    await expect(
      page.locator('[data-screen="main.shelf"]').getByRole("heading", { level: 1 }),
    ).toBeVisible();
    // Everyone here is new, so the first run lies over the shelf, but for the time when its own module is off.
    if (id !== "feature.onboarding") await passFirstRunByHand(page);
    await openFromMenu(page, "Settings");
    await expect(
      page.locator('[data-screen="main.settings"]').getByRole("heading", { level: 1 }),
    ).toBeVisible();
    await expect(page.locator(`[data-part="${id}"]`)).toHaveCount(0);
  });

  if (id === "engine.epub") continue; // the one exception: the book that is opened here is an EPUB
  test(`without ${id} a book is added, opened and turned`, async ({ page }) => {
    await goToScreen(page, { app: `/app/?off=${id}`, name: "full.reader" });
    await waitUntilTapsCount(page);
    expect(await turnPage(page)).not.toBe("");
  });
}

// What the shelf says of a book that is on it already: ../reader/opening.spec.ts.
test("without an engine the shelf takes no book", async ({ page }) => {
  const engines = MODULES.filter((module) => "opens" in module).map(({ id }) => `off=${id}`);
  await page.goto(`/app/?${engines.join("&")}#main.shelf`);
  await expect(shelfOf(page).getByRole("heading", { level: 1 })).toBeVisible();
  await expect(shelfOf(page).getByRole("button", { name: "Add book" })).toHaveCount(0);
});
