// The way from the shelf to another screen, as a reader goes it: Menu, then the row.
import type { Page } from "@playwright/test";

/**
 * Opens a screen from the menu of the shelf. With a key: a click at once, where something else has just been pressed, would
 * count as a double tap.
 *
 * @param row - The text of the row, such as "Settings".
 */
export async function openFromMenu(page: Page, row: string): Promise<void> {
  await page
    .locator('[data-screen="main.shelf"]')
    .getByRole("button", { name: /^(Menu|Меню)/ })
    .press("Enter");
  await page
    .locator('[data-screen="sheet.menu"]')
    .getByRole("button", { name: row, exact: true })
    .press("Enter");
}
