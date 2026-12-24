// Of all that is open only what the reader opened last shows an X: two of them would ask which one to press.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { OPEN_FOLD, PHONE } from "../../support/windows.ts";
import { openPage, press, settle } from "./layers.ts";

declare global {
  interface Window {
    /** The most X's that one frame has shown since `watchCloses`. */
    mostCloses: number;
  }
}

/** Counts in every frame from now on how many X's can be seen. */
async function watchCloses(page: Page): Promise<void> {
  await page.evaluate(() => {
    const count = (): void => {
      const seen = [...document.querySelectorAll(".icon-button[aria-label='Close']")].filter(
        (one) => one.checkVisibility({ visibilityProperty: true, opacityProperty: true }),
      );
      window.mostCloses = Math.max(window.mostCloses, seen.length);
      requestAnimationFrame(count);
    };
    window.mostCloses = 0;
    count();
  });
}

for (const [name, shape] of Object.entries({ "a phone": PHONE, "two pages": OPEN_FOLD })) {
  test(`${name}: never two X's, neither at rest nor while a sheet rises or sinks`, async ({
    page,
  }) => {
    await openPage(page, { at: "#main.a", shape });
    await watchCloses(page);
    const close = page.getByRole("button", { name: "Close", exact: true });
    await press(page, "open sheet.menu");
    await settle(page);
    await expect(close).toHaveCount(1);
    await press(page, "open companion.room");
    await settle(page);
    await press(page, "Close");
    await settle(page);
    await expect(page.locator(".layers-leaving")).toHaveCount(0);
    await expect(close).toHaveCount(1);
    expect(await page.evaluate(() => window.mostCloses)).toBe(1);
  });
}
