// A PDF in the app as it is published: from the file to the page, its contents, a search in it, and again without a connection (docs/SPEC.md AC-59).
import { makePdf } from "@app/samples";
import { pick } from "../support/given-files.ts";
import {
  passFirstRunByHand,
  readerOf,
  shelfOf,
  tapAt,
  waitUntilTapsCount,
} from "../support/open-book.ts";
import { expect, test } from "../support/test.ts";
import { waitUntilKept } from "./versions.ts";

const FILE = makePdf({
  title: "The lighthouse",
  author: "Mira Hill",
  language: "en",
  pages: [["The sea was calm."], ["Then a ship came."], ["It was long."]],
  contents: [
    { title: "The sea", page: 0 },
    { title: "The ship", page: 1 },
  ],
  hasScan: true,
});

// One page at a time: in a wide window a sheet beside the book makes one page of two, and closing it makes two again.
test.use({ viewport: { width: 420, height: 800 } });

test("a PDF opens, is searched, keeps its page, and is there without a connection", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await passFirstRunByHand(page);
  await waitUntilKept(page);
  await pick(page, [{ name: "a.pdf", mimeType: "", buffer: Buffer.from(FILE) }]);
  await shelfOf(page).getByRole("button", { name: "The lighthouse" }).first().click();
  await waitUntilTapsCount(page);
  const reader = readerOf(page);
  await expect(reader.getByAltText("1 / 4", { exact: true })).toBeInViewport();

  await tapAt(page, 0.5);
  await reader.getByRole("button", { name: "Contents", exact: true }).click();
  await page.getByRole("button", { name: "The ship" }).click();
  await expect(reader).toContainText("Page 2 of 4");

  await tapAt(page, 0.5);
  await reader.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: "Search in the book" }).click();
  await page.locator('[data-screen="sheet.search"]').getByRole("textbox").fill("long");
  await page.getByRole("button", { name: "It was long. Page 3" }).click();
  await expect(reader).toContainText("Page 3 of 4");
  await page.keyboard.press("ArrowRight");
  await expect(reader).toContainText("Page 4 of 4"); // the old scan, whose decoder is a part of its own
  await expect(reader.getByAltText("4 / 4", { exact: true })).toBeInViewport();
  await waitUntilKept(page);

  await context.setOffline(true);
  await page.reload();
  await expect(readerOf(page).getByAltText("4 / 4", { exact: true })).toBeInViewport();
  await page.keyboard.press("ArrowLeft");
  await expect(readerOf(page).getByAltText("3 / 4", { exact: true })).toBeInViewport();
});
