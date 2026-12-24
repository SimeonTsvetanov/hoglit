// The app with one module off. The list comes from MODULES, so a new module joins by itself.
import { featureOnboarding } from "../../../../app/src/features/onboarding/index.ts";
import { MODULES } from "../../../../app/src/modules.ts";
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
    if (id !== featureOnboarding.id) {
      await page.getByRole("button", { name: "Start" }).press("Enter");
    }
    await page.getByRole("button", { name: "Settings" }).click();
    await expect(
      page.locator('[data-screen="main.settings"]').getByRole("heading", { level: 1 }),
    ).toBeVisible();
    await expect(page.locator(`[data-part="${id}"]`)).toHaveCount(0);
  });
}
