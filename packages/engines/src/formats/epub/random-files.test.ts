// Files come from anywhere: whatever is in one, the engine answers and does not throw. The kit asks this of one damaged
// file; here it is hundreds, each other than the last.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Bytes, Result } from "@app/core/contracts";
import { readBook } from "@app/samples";
import { fileOf } from "@app/engines/books/kit";
import { knowsEpub } from "./knows-epub.ts";
import { epubOpener } from "./opener.ts";
import { makeEpub } from "./test/epub-files.ts";

const CODES = ["READER_FILE_DAMAGED", "READER_FILE_LOCKED", "READER_FILE_TOO_LARGE"];

function expectAnswer(result: Result<unknown>): void {
  if (!result.ok) expect(CODES).toContain(result.error.code);
}

/** Opens a file and, if that works, asks for all of its parts. */
async function useBook(bytes: Bytes): Promise<void> {
  knowsEpub(bytes);
  const opened = await epubOpener.open(fileOf(bytes));
  expectAnswer(opened);
  if (!opened.ok) return;
  const book = opened.value;
  expectAnswer(await book.countOutline());
  if (book.cover !== undefined) expectAnswer(await book.loadPicture(book.cover));
  for (let chapter = 0; chapter < Math.min(book.chapterCount, 3); chapter += 1) {
    expectAnswer(await book.loadChapter(chapter));
  }
  book.close();
}

/** Changes a book in some places: the sizes and names in its lists, and what is packed. */
function spoil(book: Bytes, changes: readonly (readonly [place: number, byte: number])[]): Bytes {
  const spoilt = book.slice();
  for (const [place, byte] of changes) spoilt[Math.floor(place * book.length)] = byte;
  return spoilt;
}

const byte = fc.integer({ min: 0, max: 255 });
const place = fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true });
const changes = fc.array(fc.tuple(place, byte), { minLength: 1, maxLength: 12 });
/** Characters of markup in any order, because random letters hardly ever make a tag. */
const markup = fc
  .array(
    fc.constantFrom(
      ...["<", ">", "</", "/>", "<!--", "<![CDATA[", "<!DOCTYPE [", '"', "=", "&#x", ";", " "],
      ...[
        "metadata",
        "manifest",
        "item",
        "spine",
        "itemref",
        " id=",
        ' href="',
        "body",
        "p0",
        "\u0000",
      ],
    ),
    { maxLength: 80 },
  )
  .map((parts) => parts.join(""));

// Each test reads up to 300 books. On a computer that does much else, that takes longer than the five seconds of a usual test.
describe("a file with anything in it", { timeout: 30_000 }, () => {
  it("never makes the engine throw when its bytes are random", async () => {
    await fc.assert(
      fc.property(fc.uint8Array({ maxLength: 6000 }), fc.boolean(), async (random, isZip) => {
        await useBook(Uint8Array.from(isZip ? [0x50, 0x4b, 3, 4, ...random] : random));
      }),
      { numRuns: 300 },
    );
  });

  it.each([
    ["a small book", makeEpub()],
    ["the hostile sample", readBook("hostile")],
  ])("never makes the engine throw when it is %s with wrong bytes in it", async (_, book) => {
    await fc.assert(
      fc.property(changes, async (some) => useBook(spoil(book, some))),
      { numRuns: 40 },
    );
  });

  it("never makes the engine throw when it is a book that ends too early", async () => {
    const book = makeEpub();
    await fc.assert(fc.property(place, async (end) => useBook(book.slice(0, end * book.length))));
  });

  it.each([
    "META-INF/container.xml",
    "META-INF/encryption.xml",
    "OEBPS/book.opf",
    "OEBPS/one.xhtml",
  ])("never makes the engine throw when its %s is random markup", async (path) => {
    await fc.assert(
      fc.property(markup, async (text) => useBook(makeEpub({ files: { [path]: text } }))),
      { numRuns: 40 },
    );
  });
});
