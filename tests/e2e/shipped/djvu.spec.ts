// A scanned book in the app as it is published: a worker draws its pages under the policy of the app, and they are there again without a
// connection.
import { readDjvu } from "@app/samples";
import { pick } from "../support/given-files.ts";
import { passFirstRunByHand, readerOf, shelfOf, waitUntilTapsCount } from "../support/open-book.ts";
import { expect, test } from "../support/test.ts";
import { waitUntilKept } from "./versions.ts";

test("a DjVu opens with its pages drawn, turns, and is there without a connection", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await passFirstRunByHand(page);
  await waitUntilKept(page);
  await pick(page, [{ name: "a.djvu", mimeType: "", buffer: Buffer.from(readDjvu()) }]);
  await shelfOf(page).getByRole("button", { name: "The sea" }).first().click();
  await waitUntilTapsCount(page);
  const reader = readerOf(page);
  const first = reader.getByAltText("1 / 3", { exact: true });
  await expect(first).toBeInViewport();
  await expect(first).toHaveJSProperty("naturalWidth", 240);
  await page.keyboard.press("ArrowRight");
  await expect(reader).toContainText("Pages 2–3 of 3");
  await waitUntilKept(page);

  await context.setOffline(true);
  await page.reload();
  await expect(readerOf(page)).toContainText("Pages 2–3 of 3");
  await expect(readerOf(page).getByAltText("3 / 3", { exact: true })).toBeInViewport();
});
