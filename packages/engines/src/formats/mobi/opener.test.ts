import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Bytes } from "@app/core/contracts";
import { OPENER_KIT, type OpenerBench, valueOf } from "@app/core/contracts/kit";
import { bodyOf, chapterOf, fileOf, makeNoise } from "@app/engines/books/kit";
import { makeMp3, type MobiParts, packZip, readBook, readText } from "@app/samples";
import { engineMobi } from "./module.ts";
import { mobiOpener } from "./opener.ts";
import { makeBytes, NEW_BOOK, openParts, PNG } from "./test/open-mobi.ts";

const { opens } = engineMobi;
if (opens === undefined) throw new Error("The manifest names no opener.");

const encode = (text: string): Bytes => new TextEncoder().encode(text);

const OLD_BOOK: MobiParts = {
  text:
    "<html><head><guide></guide></head><body><h1>One</h1><p>Once there was the sea.</p><mbp:pagebreak/>" +
    '<h1>Two</h1><p>And the sea <a filepos=0000000040>again</a>.</p><img recindex="00001"/></body></html>',
  contents: [
    { title: "One", place: 40 },
    { title: "Two", place: 115 },
  ],
  pictures: [PNG],
  cover: 0,
  language: "en",
};

const BOOKS: readonly (readonly [string, Bytes])[] = [
  ["an old book", makeBytes(OLD_BOOK)],
  ["an old book as it is", makeBytes({ ...OLD_BOOK, packing: "none" })],
  ["an old book in the second packing", makeBytes({ ...OLD_BOOK, packing: "huffman" })],
  ["an old book with more behind each piece", makeBytes({ ...OLD_BOOK, hasTrailing: true })],
  ["a new book", makeBytes(NEW_BOOK)],
  ["both in one file", makeBytes(OLD_BOOK, NEW_BOOK)],
];

const bench = (sound: Bytes): OpenerBench => ({
  opens,
  sound: fileOf(sound),
  large: fileOf(makeBytes({ ...OLD_BOOK, pictures: [makeNoise(3 * 1024 * 1024)] })),
  damaged: fileOf(sound.slice(0, 400)),
  foreign: [
    fileOf(readBook("alice")),
    fileOf(makeMp3({ seconds: 1 })),
    fileOf(packZip(new Map([["001.jpg", encode("waves")]]))),
    fileOf(encode(readText("alice-1"))),
    fileOf(encode("The database of a Palm holds many things, such as a BOOKMOBI.")),
  ],
});

describe.each(BOOKS)("%s", (_, file) => {
  it.each(OPENER_KIT)("$promise", ({ run }) => run(bench(file)));
});

describe("what a book says of itself", () => {
  it("is its title, its authors, its language and its cover", async () => {
    const book = await openParts({
      ...OLD_BOOK,
      title: "The sea &amp; I",
      authors: ["Mira Hill; Ivan Vazov", "Elin &amp; Pelin"],
    });
    expect(book).toMatchObject({
      format: "mobi",
      title: "The sea & I",
      authors: ["Mira Hill", "Ivan Vazov", "Elin", "Pelin"],
      language: "en",
      cover: "p0",
    });
    expect(valueOf(await book.loadPicture("p0"), "the cover")).toEqual({
      bytes: PNG,
      mediaType: "image/png",
    });
  });

  it.each([
    [2, "bg"],
    [0x409, "en"],
    [0xc1a, "sr"],
    [0, undefined],
  ])("is the language that Windows counts as %d, when no other is written", async (locale, tag) => {
    expect((await openParts({ locale })).language).toBe(tag);
  });

  it("is no cover when the file has no such picture", async () => {
    expect((await openParts({ cover: 5 })).cover).toBeUndefined();
  });
});

describe("a text", () => {
  // Longer than one piece, with what each packing makes shorter.
  const LONG = `<p>${"Once there was the sea, ".repeat(600)}${"*".repeat(90)}${"море ".repeat(300)}</p>`;

  it.each([
    ["none", false],
    ["palm", false],
    ["palm", true],
    ["huffman", false],
    ["huffman", true],
  ] as const)("is whole in the packing %s (more behind it: %s)", async (packing, hasTrailing) => {
    const book = await openParts({ text: `<body>${LONG}</body>`, packing, hasTrailing });
    expect(bodyOf(await chapterOf(book))).toBe(LONG.replace(" </p>", "</p>"));
  });
});

describe("a file that is not right", () => {
  it("is locked when its text is encrypted", async () => {
    expect(await mobiOpener.open(fileOf(makeBytes({ isLocked: true })))).toMatchObject({
      ok: false,
      error: { code: "READER_FILE_LOCKED" },
    });
  });

  it("shows the old book when the new one in it is broken", async () => {
    const file = makeBytes(OLD_BOOK, NEW_BOOK);
    const mark = "MOBI";
    const letters = new TextDecoder("windows-1252").decode(file);
    file.fill(0, letters.lastIndexOf(mark), letters.lastIndexOf(mark) + 4);
    const book = valueOf(await mobiOpener.open(fileOf(file)), "the old book");
    expect(book.title).toBe("The sea");
  });

  it("opens without its contents when their list is broken", async () => {
    const file = makeBytes({ ...OLD_BOOK, text: "<body><p>1</p></body>", packing: "none" });
    file.fill(0, new TextDecoder("windows-1252").decode(file).indexOf("INDX"), undefined);
    const book = await mobiOpener.open(fileOf(file));
    expect(book.ok).toBe(true);
  });

  it.each(BOOKS)("never throws, whatever byte is another one: %s", async (_, sound) => {
    await fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.nat(sound.length - 1), fc.nat(255)), { minLength: 1, maxLength: 8 }),
        async (changes) => {
          const file = sound.slice();
          for (const [at, byte] of changes) file[at] = byte;
          const opened = await mobiOpener.open(fileOf(file));
          if (!opened.ok) return;
          await opened.value.countOutline();
          await opened.value.loadChapter(0);
        },
      ),
      { numRuns: 150 },
    );
  });
});
