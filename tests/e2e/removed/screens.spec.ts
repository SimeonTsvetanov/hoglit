// The app after a module was deleted. Run by `pnpm test:removal` in a copy of the repository, with the settings in
// scripts/removal/playwright.config.ts. `pnpm e2e` leaves it out: with every module there it would say nothing new.
import type { Locator } from "@playwright/test";
import { DORMANT } from "../../../app/src/dormant.ts";
import { MODULES } from "../../../app/src/modules.ts";
import { listScreens } from "../../../app/src/shell/layers/index.ts";
import { expect, test } from "../support/test.ts";

/** The modules that are left and run in the built app. */
const RUNNING = MODULES.filter(({ id }) => !DORMANT.has(id));

/**
 * Waits for a screen with everything on it. A section comes later than the heading, and when it breaks, only the
 * console says so: our `test` then fails.
 */
async function expectWholeScreen(screen: Locator): Promise<void> {
  await expect(screen.getByRole("heading").first()).toBeVisible();
  await expect(screen.locator('[aria-busy="true"]')).toHaveCount(0);
}

// Only the start without an address asks the modules which screen comes first, so only this test finds a module that
// answers with a screen that is gone. When none is asked, the shelf is the right answer.
test("the app opens", async ({ page }) => {
  const isAsked = RUNNING.some((module) => "slots" in module && "app.opening" in module.slots);
  await page.goto("/");
  await expectWholeScreen(page.locator(isAsked ? "[data-screen]" : '[data-screen="main.shelf"]'));
});

for (const name of listScreens(RUNNING)) {
  test(`${name} opens`, async ({ page }) => {
    await page.goto(`/#${name}`);
    await expectWholeScreen(page.locator(`[data-screen="${name}"]`));
  });
}
