import { describe, expect, it } from "vitest";
import type { Publication } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { fileOf } from "@app/engines/books/kit";
import { epubOpener } from "./opener.ts";
import { makeEpub } from "./test/epub-files.ts";

const PICTURE = '<item id="p" href="a.png" media-type="image/png"/>';

/** Opens a book with the pictures `a.png`, `b.jpg`, `Cover.jpg` and `discover.jpg`, of which these lines list some. */
async function openWith(metadata: string, items: string): Promise<Publication> {
  const files = {
    "OEBPS/a.png": "waves",
    "OEBPS/b.jpg": "sand",
    "OEBPS/Cover.jpg": "sand",
    "OEBPS/discover.jpg": "sand",
  };
  return valueOf(await epubOpener.open(fileOf(makeEpub({ metadata, items, files }))), "the book");
}

/** Returns what the cover of such a book shows, or `undefined` when it has none. */
async function coverOf(metadata: string, items: string): Promise<string | undefined> {
  const book = await openWith(metadata, items);
  if (book.cover === undefined) return undefined;
  const { bytes, mediaType } = valueOf(await book.loadPicture(book.cover), "the cover");
  return `${mediaType} ${new TextDecoder().decode(bytes)}`;
}

describe("the cover of an EPUB", () => {
  it.each([
    [
      "EPUB 3 calls so",
      '<meta name="cover" content="p"/>',
      `${PICTURE}<item id="q" href="b.jpg" media-type="image/jpeg" properties="svg cover-image"/>`,
      "image/jpeg sand",
    ],
    [
      "EPUB 3 calls so, with a line break in between",
      "",
      `${PICTURE}<item id="q" href="b.jpg" media-type="image/jpeg" properties="svg\ncover-image"/>`,
      "image/jpeg sand",
    ],
    [
      "EPUB 2 names in its metadata, before one that is only called so",
      '<meta name="cover" content="p"/>',
      `<item id="cover" href="b.jpg" media-type="image/jpeg"/>${PICTURE}`,
      "image/png waves",
    ],
    [
      "has spaces around its type",
      "",
      '<item id="cover" href="a.png" media-type=" image/png "/>',
      "image/png waves",
    ],
    [
      "EPUB 2 names in its metadata",
      '<meta name="cover" content="q"/>',
      `${PICTURE}<item id="q" href="b.jpg" media-type="image/jpeg"/>`,
      "image/jpeg sand",
    ],
    [
      "is only called so in the list",
      "",
      `${PICTURE}<item id="cover-image" href="b.jpg" media-type="IMAGE/JPEG"/>`,
      "image/jpeg sand",
    ],
    [
      "lies in a file of that name",
      "",
      `${PICTURE}<item id="q" href="Cover.jpg" media-type="image/jpeg"/>`,
      "image/jpeg sand",
    ],
  ])("is the picture that %s", async (_, metadata, items, expected) => {
    expect(await coverOf(metadata, items)).toBe(expected);
  });

  it.each([
    ["only names a page", '<item id="cover" href="one.xhtml" media-type="application/xhtml+xml"/>'],
    ["is not in the archive", '<item id="cover" href="no.png" media-type="image/png"/>'],
    [
      "lies on the internet",
      '<item id="cover" href="https://example.com/a.png" media-type="image/png"/>',
    ],
    ["has a type that is none", '<item id="cover" href="a.png" media-type="image/&lt;b>"/>'],
    ["is any picture", PICTURE],
    ["only ends in the word", '<item id="discover" href="discover.jpg" media-type="image/jpeg"/>'],
    [
      "only begins with the word",
      '<item id="covered-bridge" href="a.png" media-type="image/png"/>',
    ],
  ])("is missing when what the book offers %s", async (_, items) => {
    expect(await coverOf("", items)).toBeUndefined();
  });
});

describe("the name of a picture", () => {
  it("says nothing of the archive, and is the only way to a file in it", async () => {
    const book = await openWith("", '<item id="cover" href="a.png" media-type="image/png"/>');
    expect(book.cover).toMatch(/^p\d+$/);
    await expect(book.loadPicture("OEBPS/a.png")).rejects.toThrow("gave no picture the name");
  });
});
