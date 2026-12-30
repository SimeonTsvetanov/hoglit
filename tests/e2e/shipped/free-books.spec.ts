// The free books in the app as it ships: a search, a recording that comes to the shelf, and a text that a browser cannot bring. The
// library is made up here, so only the last test asks the real one, at night.
import type { Locator, Page } from "@playwright/test";
import { recording } from "../support/given-files.ts";
import { passFirstRunByHand, shelfOf } from "../support/open-book.ts";
import { openFromMenu } from "../support/open-from-menu.ts";
import { expect, test } from "../support/test.ts";

const CORS = { "access-control-allow-origin": "*" };

const listOn = (page: Page): Locator => page.locator('[data-screen="main.free-books"]');
const sheetOn = (page: Page): Locator => page.locator('[data-screen="sheet.free-book"]');

/** Answers as archive.org does, with two short chapters. Returns the addresses that were asked for. */
async function makeUpLibrary(page: Page): Promise<readonly string[]> {
  const asked: string[] = [];
  await page.route("https://archive.org/**", (route) => {
    const address = route.request().url();
    asked.push(address);
    if (address.includes("/metadata/")) {
      const files = ["1_64kb.mp3", "2_64kb.mp3"].map((name) => ({ name, format: "64Kbps MP3" }));
      return route.fulfill({ json: { files }, headers: CORS });
    }
    const track = address.includes("/1_") ? 1 : 2;
    const { buffer } = recording("chapter.mp3", {
      seconds: 2,
      title: `Chapter ${String(track)}`,
      album: "Adventures of Sherlock Holmes",
      track,
    });
    return route.fulfill({ body: buffer, headers: CORS });
  });
  return asked;
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await passFirstRunByHand(page);
});

test("a recording is found, brought by the hedgehog, and opens from its sheet", async ({
  page,
}) => {
  const asked = await makeUpLibrary(page);
  await openFromMenu(page, "Free books");
  const list = listOn(page);
  await list.getByRole("button", { name: "To listen to" }).click();
  await list.getByRole("button", { name: "Mysteries" }).click();
  await list.getByRole("textbox").fill("doyle adventures sherlock");
  await list
    .getByRole("button", { name: /^Adventures of Sherlock Holmes/ })
    .first()
    .click();
  expect(asked, "Nobody is asked before the reader takes a book").toEqual([]);

  const sheet = sheetOn(page);
  await sheet.getByRole("button", { name: "Put it on my shelf" }).click();
  await expect(sheet.getByRole("heading", { name: "It is on your shelf!" })).toBeVisible({
    timeout: 15_000,
  });
  expect(asked).toHaveLength(3);
  await sheet.getByRole("button", { name: "Listen" }).click();
  await expect(page.locator('[data-screen="full.player"]')).toBeVisible();
  await page.goBack();
  await expect(shelfOf(page).locator("[data-book]")).toHaveCount(1);
});

test("a book to read leads to its library, and the empty shelf leads to the lists", async ({
  page,
}) => {
  await shelfOf(page).getByRole("button", { name: "Take a free one" }).click();
  await listOn(page).getByRole("textbox").fill("pride and prejudice");
  await listOn(page)
    .getByRole("button", { name: /^Pride and Prejudice/ })
    .first()
    .click();
  await expect(
    sheetOn(page).getByRole("link", { name: "See it at Project Gutenberg" }),
  ).toHaveAttribute("href", /^https:\/\/www\.gutenberg\.org\/ebooks\/\d+$/);
  await expect(sheetOn(page).getByRole("button", { name: "Put it on my shelf" })).toHaveCount(0);
});

test("a library that does not answer is said in words, and the book can be tried again", async ({
  page,
}) => {
  await page.route("https://archive.org/**", (route) => route.fulfill({ json: {}, headers: CORS }));
  await openFromMenu(page, "Free books");
  await listOn(page).getByRole("button", { name: "To listen to" }).click();
  await listOn(page).locator(".catalogue-book").first().click();
  await sheetOn(page).getByRole("button", { name: "Put it on my shelf" }).click();
  await expect(sheetOn(page).getByRole("alert")).toBeVisible();
  await expect(sheetOn(page).getByRole("button", { name: "Put it on my shelf" })).toBeVisible();
});

test("a recording comes from the real library @real-library", async ({ page }) => {
  test.setTimeout(300_000); // because the libraries of the real world are slow at times
  await openFromMenu(page, "Free books");
  const list = listOn(page);
  await list.getByRole("button", { name: "To listen to" }).click();
  await list.getByRole("textbox").fill("Стихотворения");
  await list
    .getByRole("button", { name: /^Стихотворения/ })
    .first()
    .click();
  const sheet = sheetOn(page);
  await sheet.getByRole("button", { name: "Put it on my shelf" }).click();
  await expect(sheet.getByRole("heading", { name: "It is on your shelf!" })).toBeVisible({
    timeout: 240_000, // with every try that the app makes when a library is busy
  });
  await sheet.getByRole("button", { name: "Listen" }).click();
  await expect(page.locator('[data-screen="full.player"]')).toBeVisible();
});
