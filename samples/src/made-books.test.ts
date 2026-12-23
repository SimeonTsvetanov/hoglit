// The books that are made when a test asks: the KEPUB, the damaged, the locked and the too large ones. The hostile one, which
// is made then too, has tests of its own in hostile.test.ts.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { MadeBookName } from "./names.ts";
import { makeCrowdedBook, makeOversizedBook, readBook } from "./shelf.ts";
import { readPage, readZip } from "./test/read-zip.ts";
import { readWords } from "./test/words.ts";

const CHAPTERS = ["EPUB/chapter-1.xhtml", "EPUB/chapter-2.xhtml"];
const PACKAGE = "EPUB/package.opf";
const MEGABYTE = 1024 * 1024;

const listPaths = (book: Uint8Array): readonly string[] => readZip(book).map(({ path }) => path);

/** The SHA-256 of each book, as its record holds it for a book on the shelf. A new book needs a line here to compile. */
const FINGERPRINTS: Readonly<Record<MadeBookName, string>> = {
  "chestnut-yard-kepub": "dd8b46788b7cc7f972ef9da38f1e8171c5326a9c53c1e21310afdb95d25ab613",
  "damaged-cut": "55de79b625f07c0a94c69d36f9bef906f7623c96fc52cb031c324f0b7191311e",
  "damaged-package": "27552b74693abef14c4629e2c9f0ad898695ceaa5b6157295953c7c4a6cabacd",
  hostile: "44439576f0fce95ce8b75c890a5cdcda7524ace5d418ae1224c9ca5e043f6a5f",
  locked: "28bf3f7e73c783d7faa871d64a71e5271fb2acccc8d6c5b4bee0740dfe44b949",
};

describe("a book that is made when a test asks", () => {
  it.each(Object.entries(FINGERPRINTS))("has not changed unnoticed: %s", (name, fingerprint) => {
    // because Object.entries forgets that its keys are names of books
    const book = readBook(name as MadeBookName);

    expect(
      createHash("sha256").update(book).digest("hex"),
      "When the change is wanted, write the new fingerprint into FINGERPRINTS.",
    ).toBe(fingerprint);
  });
});

describe("the KEPUB", () => {
  const kepub = readBook("chestnut-yard-kepub");

  it.each(CHAPTERS)("has the same text as the EPUB: %s", (path) => {
    expect(readWords(readPage(kepub, path))).toBe(
      readWords(readPage(readBook("chestnut-yard"), path)),
    );
  });

  it.each(CHAPTERS)("wraps every piece of text in a span with a number of its own: %s", (path) => {
    const page = readPage(kepub, path);
    const ids = [...page.matchAll(/<span class="koboSpan" id="(kobo\.\d+\.\d+)">/g)].map(
      ([, id]) => id,
    );
    const outside = page
      .slice(page.indexOf("<body"), page.indexOf("</body>"))
      .replaceAll(/<span class="koboSpan"[^>]*>[^<]*<\/span>/g, "")
      .replaceAll(/<[^>]+>/g, "");

    expect(ids.slice(0, 2)).toEqual(["kobo.1.1", "kobo.2.1"]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(outside.trim()).toBe("");
  });

  it.each(CHAPTERS)("has more than one piece in a paragraph of several sentences: %s", (path) => {
    const page = readPage(kepub, path);

    expect(page.split("koboSpan").length).toBeGreaterThan(page.split("<p>").length + 10);
  });
});

describe("a damaged book", () => {
  it("ends in the middle", () => {
    const whole = readBook("chestnut-yard");

    expect(readBook("damaged-cut")).toEqual(whole.slice(0, Math.floor(whole.length / 2)));
    expect(() => readZip(readBook("damaged-cut"))).toThrow("The archive has no directory.");
  });

  it("is a sound archive without the file that lists its parts", () => {
    const paths = listPaths(readBook("damaged-package"));

    expect(paths).toContain("META-INF/container.xml");
    expect(paths).not.toContain(PACKAGE);
  });
});

describe("the locked book", () => {
  it("says which files are locked, and they are noise", () => {
    const book = readBook("locked");
    const marks = readPage(book, "META-INF/encryption.xml");

    expect(listPaths(book)).toContain("META-INF/rights.xml");
    expect([...marks.matchAll(/URI="([^"]+)"/g)].map(([, path]) => path)).toEqual(CHAPTERS);
    for (const { bytes } of readZip(book).filter(({ path }) => CHAPTERS.includes(path))) {
      expect(bytes).toHaveLength(4096);
      expect(new TextDecoder().decode(bytes)).not.toContain("<");
    }
  });
});

describe("a book that is too large", () => {
  it("is as large as asked, and small while it is packed", () => {
    const book = makeOversizedBook({ unpackedBytes: 5 * MEGABYTE + 7 });
    const document = readZip(book).find(({ path }) => path === PACKAGE);

    expect(document?.bytes).toHaveLength(5 * MEGABYTE + 7);
    expect(document?.claimedSize).toBe(5 * MEGABYTE + 7);
    expect(book.length).toBeLessThan(MEGABYTE / 10);
  });

  it("can lie about its size", () => {
    const book = makeOversizedBook({ unpackedBytes: 2 * MEGABYTE, claimedBytes: 1000 });
    const document = readZip(book).find(({ path }) => path === PACKAGE);

    expect(document?.claimedSize).toBe(1000);
    expect(document?.bytes).toHaveLength(2 * MEGABYTE);
  });

  it("is a right book in everything else", () => {
    const text = readPage(makeOversizedBook({ unpackedBytes: MEGABYTE }), PACKAGE);

    expect(text.trimEnd()).toBe(readPage(readBook("chestnut-yard"), PACKAGE).trimEnd());
  });

  it.each([
    {
      size: { unpackedBytes: 10 },
      says: "unpackedBytes is 10. Ask for a whole number, at least 944.",
    },
    {
      size: { unpackedBytes: NaN },
      says: "unpackedBytes is NaN. Ask for a whole number, at least 944.",
    },
    {
      size: { unpackedBytes: MEGABYTE, claimedBytes: -1 },
      says: "claimedBytes is -1. Ask for a whole number, at least 0.",
    },
  ])("is not made with a size that cannot be: $says", ({ size, says }) => {
    expect(() => makeOversizedBook(size)).toThrow(new RangeError(says));
  });

  it("can have too many files instead", () => {
    expect(readZip(makeCrowdedBook(10_001))).toHaveLength(10_001);
  });

  it.each([0, 6, 7.5, NaN])("cannot have fewer files than the book alone: %s", (count) => {
    expect(() => makeCrowdedBook(count)).toThrow(
      new RangeError(`count is ${String(count)}. Ask for a whole number, at least 7.`),
    );
  });
});
