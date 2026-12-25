// Scroll bars that lie over their content, as on every phone. A browser that is started for tests hides them all, so what they
// spoil is seen nowhere else: on an open Fold one once stood as a grey line in the middle of the book.
import { pick, sample } from "../support/given-files.ts";
import { passFirstRunByHand, shelfOf, waitUntilTapsCount } from "../support/open-book.ts";
import { expect, test as base } from "../support/test.ts";
import { takePicture } from "../support/windows.ts";

const test = base.extend<object, { withBars: undefined }>({
  launchOptions: [
    async ({ launchOptions }, use) => {
      await use({ ...launchOptions, ignoreDefaultArgs: ["--hide-scrollbars"] });
    },
    { scope: "worker" },
  ],
});
test.use({ viewport: { width: 823, height: 590 }, isMobile: true, hasTouch: true });

test("on an open Fold nothing of the shelf below shines through an open book", async ({ page }) => {
  await page.goto("/");
  await passFirstRunByHand(page);
  await pick(page, [sample("alice"), sample("magi"), sample("walden-economy")]);
  const shelf = shelfOf(page);
  await expect(shelf.locator("[data-book]")).toHaveCount(3);
  // The bar shows itself while its page moves.
  await shelf.locator(".screen-content").evaluate((content) => {
    content.scrollBy(0, 30);
  });
  await shelf.getByRole("button", { name: /^Alice/ }).tap();
  await waitUntilTapsCount(page);
  const picture = () => takePicture(page);
  await expect.poll(async () => (await picture()).equals(await picture())).toBe(true);

  const seen = await picture();
  await shelf.evaluate((element) => {
    element.style.visibility = "hidden";
  });
  expect(seen.equals(await picture())).toBe(true);
});
