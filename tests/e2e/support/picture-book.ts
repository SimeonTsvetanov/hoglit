// A book with one picture, written here because no book on the shelf of samples has one in its text, and the way to look at it closely.
import { packBook } from "@app/samples";
import type { Page } from "@playwright/test";
import type { FileToPick } from "./given-files.ts";
import { waitUntilTapsCount } from "./open-book.ts";
import { expect } from "./test.ts";

/** The title on its cover. */
export const PICTURE_BOOK_TITLE = "The island";
/** What the book says of its picture. */
export const PICTURE_SAYS = "A map of the island";

const FILES = {
  "META-INF/container.xml":
    '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles>' +
    '<rootfile full-path="book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
  "book.opf":
    '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id">' +
    '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">the-island</dc:identifier>' +
    `<dc:title>${PICTURE_BOOK_TITLE}</dc:title><dc:language>en</dc:language></metadata><manifest>` +
    '<item id="text" href="text.xhtml" media-type="application/xhtml+xml"/>' +
    '<item id="map" href="map.svg" media-type="image/svg+xml"/></manifest>' +
    '<spine><itemref idref="text"/></spine></package>',
  "text.xhtml":
    '<html xmlns="http://www.w3.org/1999/xhtml" lang="en"><head><title>The island</title></head><body>' +
    `<p>She unrolled the map.</p><div><img src="map.svg" alt="${PICTURE_SAYS}"/></div>` +
    `${"<p>In the morning the fog was gone, and the whole island lay before them.</p>".repeat(40)}</body></html>`,
  "map.svg":
    '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="#9cc"/>' +
    '<ellipse cx="450" cy="300" rx="300" ry="180" fill="#ec9"/></svg>',
};

/** The book as a reader picks it. */
export const PICTURE_BOOK: FileToPick = {
  name: "island.epub",
  mimeType: "application/epub+zip",
  buffer: Buffer.from(
    packBook(
      new Map(Object.entries(FILES).map(([path, text]) => [path, new TextEncoder().encode(text)])),
    ),
  ),
};

/** A point of the window. */
interface Point {
  readonly x: number;
  readonly y: number;
}

/** Returns the middle of the glass on the first picture of the page, as soon as it is there. */
export async function findGlass(page: Page): Promise<Point> {
  let found: Point | undefined;
  const look = async (): Promise<boolean> => {
    // It stands beside the frame of the book, in a place that the engine keeps to itself, and only the frame leads there.
    const frame = page.frames().find((one) => one.url() === "about:srcdoc");
    found = await frame?.evaluate(() => {
      const around = window.frameElement?.parentNode;
      const box = around?.querySelector("[data-glass]")?.getBoundingClientRect();
      return box && { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    });
    return found !== undefined;
  };
  await expect.poll(look, { message: "a glass lies on the picture" }).toBe(true);
  if (found === undefined) throw new Error("The glass went away again.");
  return found;
}

/** Opens the first picture on the page of the open book, and waits until it stands in the window. */
export async function openFirstPicture(page: Page): Promise<void> {
  await waitUntilTapsCount(page);
  const { x, y } = await findGlass(page);
  await page.mouse.click(x, y);
  await expect(
    page.locator('.monocle-seen:is([data-stage="open"], [data-stage="appearing"])'),
  ).toBeVisible();
}
