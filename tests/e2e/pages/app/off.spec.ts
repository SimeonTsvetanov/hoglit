// The app with one module off: AC-24 of docs/SPEC.md. The list comes from MODULES, so a new module joins by itself.
import { MODULES } from "../../../../app/src/modules.ts";
import { goToScreen } from "../../support/go-to-screen.ts";
import { shelfOf, turnPage, waitUntilTapsCount } from "../../support/open-book.ts";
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
    // Everyone here is new, so the first run lies over the shelf, but for the time when its own module is off. A key and no
    // click: Settings lies where Start was, and there the guard against double taps (double-tap.ts) stops a quick one.
    if (id !== "feature.onboarding") {
      await page.getByRole("button", { name: "Start" }).press("Enter");
    }
    await page.getByRole("button", { name: "Settings" }).click();
    await expect(
      page.locator('[data-screen="main.settings"]').getByRole("heading", { level: 1 }),
    ).toBeVisible();
    await expect(page.locator(`[data-part="${id}"]`)).toHaveCount(0);
  });

  if (id === "engine.epub") continue; // the one exception: without the only format no book opens
  test(`without ${id} a book is added, opened and turned`, async ({ page }) => {
    await goToScreen(page, { app: `/app/?off=${id}`, name: "full.reader" });
    await waitUntilTapsCount(page);
    expect(await turnPage(page)).not.toBe("");
  });
}

// What the shelf says of a book that is on it already: ../reader/opening.spec.ts.
test("without engine.epub the shelf takes no book", async ({ page }) => {
  await page.goto("/app/?off=engine.epub#main.shelf");
  await expect(shelfOf(page).getByRole("heading", { level: 1 })).toBeVisible();
  await expect(shelfOf(page).getByRole("button", { name: "Add" })).toHaveCount(0);
});
