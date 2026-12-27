// The links of a book. The mark of a note shows the note on a sheet over the page, as an e-reader does, and every other link
// leads to its place, from which Back returns. The book is written here: no book on the shelf has a note.
import { packBook } from "@app/samples";
import type { Page } from "@playwright/test";
import { readerOf, shelfOf, waitUntilTapsCount } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import { BOOK_FILE } from "./book-file.ts";
import { wordsOn } from "./open-book.ts";

const page = (body: string): string =>
  `<html xmlns="http://www.w3.org/1999/xhtml" lang="en"><head><title>The north</title></head><body>${body}</body></html>`;

const FILES = {
  "META-INF/container.xml":
    '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles>' +
    '<rootfile full-path="book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
  "book.opf":
    '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id">' +
    '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">the-north</dc:identifier>' +
    "<dc:title>The north</dc:title><dc:language>en</dc:language></metadata><manifest>" +
    '<item id="text" href="text.xhtml" media-type="application/xhtml+xml"/>' +
    '<item id="notes" href="notes.xhtml" media-type="application/xhtml+xml"/></manifest>' +
    '<spine><itemref idref="text"/><itemref idref="notes"/></spine></package>',
  "text.xhtml": page(
    '<p>They rode to Fornost<a id="mark" href="notes.xhtml#note1"><sup>[1]</sup></a> before the snow came, and ' +
      'saw nobody on the road. <a id="onward" href="notes.xhtml">The notes of the book</a> say more of it.</p>',
  ),
  "notes.xhtml": page(
    '<h1>Notes</h1><p id="note1"><a href="text.xhtml#mark">[1]</a> A town of the north, long in ruins.</p>' +
      '<p id="note2">[2] A river that nobody crosses.</p>',
  ),
};

const BOOK = packBook(
  new Map(Object.entries(FILES).map(([path, text]) => [path, new TextEncoder().encode(text)])),
);

test.use({ viewport: { width: 420, height: 800 }, hasTouch: true });

test.beforeEach(async ({ page: window }) => {
  await window.route(BOOK_FILE, (route) => route.fulfill({ body: Buffer.from(BOOK) }));
  await window.goto("/reader/");
  await shelfOf(window).getByRole("button", { name: "The north" }).click();
  await waitUntilTapsCount(window);
  await expect.poll(() => wordsOn(window)).toContain("Fornost");
});

/** Returns a point on an element of the book, as one of the window. */
async function pointOf(window: Page, selector: string): Promise<{ x: number; y: number }> {
  const frame = window.frames().find((one) => one.url() === "about:srcdoc");
  const frameBox = await (await frame?.frameElement())?.boundingBox();
  if (frame === undefined || !frameBox) throw new Error("No book is open.");
  // Of its first line: a link that breaks over two has its middle beside both.
  const box = await frame.evaluate((wanted) => {
    const [line] = document.querySelector(wanted)?.getClientRects() ?? [];
    return {
      x: (line?.x ?? 0) + (line?.width ?? 0) / 2,
      y: (line?.y ?? 0) + (line?.height ?? 0) / 2,
    };
  }, selector);
  return { x: box.x + frameBox.x, y: box.y + frameBox.y };
}

const sheetOf = (window: Page) => window.getByRole("region", { name: "Note in the book" });

test("a tap on the mark of a note shows the note over the page, and the page stays", async ({
  page: window,
}) => {
  const { x, y } = await pointOf(window, "#mark");
  await window.touchscreen.tap(x, y);
  await expect(sheetOf(window)).toContainText("[1] A town of the north, long in ruins.");
  await expect(sheetOf(window)).not.toContainText("A river");
  expect(await wordsOn(window)).toContain("Fornost");

  await sheetOf(window).getByRole("button", { name: "Go to the note" }).click();
  await expect(sheetOf(window)).toBeHidden();
  await expect.poll(() => wordsOn(window)).toContain("long in ruins");
  await window.goBack();
  await expect.poll(() => wordsOn(window)).toContain("Fornost");
  await expect(readerOf(window)).toBeVisible();
});

test("a tap on any other link leads to its place, and Back returns to the page", async ({
  page: window,
}) => {
  const { x, y } = await pointOf(window, "#onward");
  await window.touchscreen.tap(x, y);
  await expect.poll(() => wordsOn(window)).toContain("Notes");
  await expect(sheetOf(window)).toBeHidden();
  await window.goBack();
  await expect.poll(() => wordsOn(window)).toContain("Fornost");
});

test("the mark of a note that leads back shows the words around it", async ({ page: window }) => {
  const onward = await pointOf(window, "#onward");
  await window.touchscreen.tap(onward.x, onward.y);
  await expect.poll(() => wordsOn(window)).toContain("Notes");
  const { x, y } = await pointOf(window, "a[data-link]");
  await window.touchscreen.tap(x, y);
  await expect(sheetOf(window)).toContainText("They rode to Fornost[1] before the snow came");
});
