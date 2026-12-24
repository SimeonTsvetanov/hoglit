// The screen of the hedgehog and the way to it, for its specs.
import type { Locator, Page } from "@playwright/test";
import { shelfOf } from "./kept-reading.ts";

/** The screen of the hedgehog. */
export const hedgehog = (page: Page): Locator => page.locator('[data-screen="companion.home"]');

/** Goes from the shelf through the room to the screen of a hedgehog that has a name. */
export async function openHome(page: Page, button: string): Promise<void> {
  await shelfOf(page).getByRole("button", { name: button }).click();
  await page
    .locator('[data-screen="companion.room"]')
    .getByRole("button", { name: button })
    .click();
}
