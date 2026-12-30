// The hedgehog with its monocle, on the way into a picture of a book: it is seen, and what moves runs as on a phone (group "smooth").
import { findGlass, PICTURE_BOOK, PICTURE_BOOK_TITLE } from "../../support/picture-book.ts";
import { pick } from "../../support/given-files.ts";
import { shelfOf, waitUntilTapsCount } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";

test("the hedgehog leads into a picture and is gone when it stands there", async ({ page }) => {
  await page.goto("/app/#main.shelf");
  await pick(page, [PICTURE_BOOK]);
  await shelfOf(page).getByRole("button", { name: PICTURE_BOOK_TITLE }).first().click();
  await waitUntilTapsCount(page);
  const { x, y } = await findGlass(page);
  await page.mouse.click(x, y);
  await expect(page.locator(".monocle[data-drawn]")).toBeVisible();
  await expect(page.locator('.monocle-seen[data-stage="open"]')).toBeVisible();
  await expect(page.locator(".monocle")).toHaveCount(0);
});
