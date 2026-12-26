import { describe, expect, it } from "vitest";
import { type BookFile, type Bytes, FIRST_BYTES, type Publication } from "@app/core/contracts";
import { loadTextOpener, OPENER_KIT, type OpenerBench, valueOf } from "@app/core/contracts/kit";
import {
  DAMAGED_BOOKS,
  makeCrowdedBook,
  makeOversizedBook,
  packBook,
  readBook,
  readRecord,
  readText,
  SOUND_BOOKS,
} from "@app/samples";
import { findListLine, fileOf, makeNoise } from "@app/engines/books/kit";
import { EPUB_LIMITS } from "./limits.ts";
import { engineEpub } from "./module.ts";
import { epubOpener } from "./opener.ts";
import { type EpubParts, makeEpub } from "./test/epub-files.ts";

// The registry does the same: it knows the engine only by its manifest.
const { opens } = engineEpub;
if (opens === undefined) throw new Error("The manifest names no opener.");

/** Returns a sample as the file that an engine is given. */
const sample = (name: Parameters<typeof readBook>[0]): BookFile => fileOf(readBook(name));

const encoder = new TextEncoder();
/** Files that are no EPUB. */
const FOREIGN: readonly Bytes[] = [
  // Two that are ZIPs too, a DOCX and a comic, and two that are none.
  packZip({ "[Content_Types].xml": "<Types/>", "word/document.xml": "<w:document/>" }),
  packZip({ "001.jpg": "waves" }),
  encoder.encode("%PDF-1.7\n"),
  encoder.encode(readText("alice-1")),
];

/** Packs files as `packBook` does, but not the one in front that makes an EPUB of them. */
function packZip(files: Readonly<Record<string, string>>): Bytes {
  const book = packBook(
    new Map(Object.entries(files).map(([path, text]) => [path, encoder.encode(text)])),
  );
  const first = book.findIndex(
    (byte, place) => place > 0 && byte === 0x50 && book[place + 2] === 3,
  );
  return book.slice(first);
}

/** A book of three megabytes, nearly all of them in one picture. */
const LARGE = makeEpub({
  items: '<item id="sea" href="sea.png" media-type="image/png"/>',
  files: { "OEBPS/sea.png": makeNoise(3 * 1024 * 1024) },
});

const bench = (name: (typeof SOUND_BOOKS)[number]): OpenerBench => ({
  opens,
  sound: sample(name),
  large: fileOf(LARGE),
  damaged: sample("damaged-cut"),
  foreign: FOREIGN.map(fileOf),
});

describe.each(SOUND_BOOKS)("%s", (name) => {
  it.each(OPENER_KIT)("$promise", ({ run }) => run(bench(name)));

  it("says of itself what its record says", async () => {
    const { title, author, language } = readRecord(name);
    const book = valueOf(await epubOpener.open(sample(name)), name);
    expect(book).toMatchObject({ format: "epub", title, language });
    expect(book.authors.map((one) => one.trim())).toEqual([author]);
  });
});

/** Opens a file as the registry does, which asks first whether the engine knows it. */
async function openKnown(file: BookFile): Promise<string> {
  const firstBytes = valueOf(await file.read(0, FIRST_BYTES), "the first bytes");
  if (opens === undefined || !(await opens.knows())(firstBytes)) return "not an EPUB";
  const opened = await (await loadTextOpener(opens)).open(file);
  return opened.ok ? opened.value.title : opened.error.code;
}

describe("the file of a book", () => {
  it("opens by its content when its name is wrong", async () => {
    // A picked file, with the name of a text and the type of a picture. An engine is told neither of them.
    const picked = new File([readBook("alice")], "alice.txt", { type: "image/png" });
    const read: BookFile["read"] = async (from, to) => ({
      ok: true,
      value: new Uint8Array(await picked.slice(from, to).arrayBuffer()),
    });
    expect(await openKnown({ size: picked.size, read })).toBe(readRecord("alice").title);
  });

  it.each(FOREIGN.map((bytes, index) => [index, bytes] as const))(
    "is no EPUB when it is another format (%i)",
    async (_, bytes) => {
      expect(await openKnown(fileOf(bytes))).toBe("not an EPUB");
    },
  );

  it.each<readonly [string, () => Bytes, string]>([
    ...DAMAGED_BOOKS.map((name) => [name, () => readBook(name), "READER_FILE_DAMAGED"] as const),
    ["locked", () => readBook("locked"), "READER_FILE_LOCKED"],
    ["with too many files", () => makeCrowdedBook(10_001), "READER_FILE_TOO_LARGE"],
    [
      "with a file that is too large",
      () => makeOversizedBook({ unpackedBytes: 101 * 1024 * 1024 }),
      "READER_FILE_TOO_LARGE",
    ],
    [
      "that lies about its size",
      () => makeOversizedBook({ unpackedBytes: 101 * 1024 * 1024, claimedBytes: 1000 }),
      "READER_FILE_DAMAGED",
    ],
  ])("is known and refused with its own code when it is %s", async (_, make, code) => {
    expect(await openKnown(fileOf(make()))).toBe(code);
  });
});

/** Changes a book so that its list gives one file a single byte, and the archive lies about its size. */
function lieAbout(book: Bytes, path: string): Bytes {
  findListLine(book, path).setUint32(24, 1, true);
  return book;
}

describe("a book that lies about one of its files", () => {
  const damaged = { ok: false, error: { code: "READER_FILE_DAMAGED" } };

  it("is damaged when nobody can tell what is locked", async () => {
    const path = "META-INF/encryption.xml";
    const book = lieAbout(makeEpub({ files: { [path]: "<encryption/>" } }), path);
    expect(await epubOpener.open(fileOf(book))).toMatchObject(damaged);
  });

  it("opens without a chapter, and counts nothing for it: the numbers of the others stay", async () => {
    const files = {
      "OEBPS/two.xhtml": "<body>Two</body>",
      "OEBPS/book.opf": `<manifest><item id="one" href="one.xhtml"/><item id="two" href="two.xhtml"/></manifest>
        <spine><itemref idref="one"/><itemref idref="two"/></spine>`,
    };
    const file = fileOf(lieAbout(makeEpub({ files }), "OEBPS/two.xhtml"));
    const book = valueOf(await epubOpener.open(file), "the book");
    const { chapters } = valueOf(await book.countOutline(), "the outline");
    expect(chapters).toEqual([
      { characters: 21, words: 5 },
      { characters: 0, words: 0 },
    ]);
    expect(await book.loadChapter(1)).toMatchObject(damaged);
    expect(await book.loadChapter(0)).toMatchObject({ ok: true });
  });
});

describe("a book that would take too much memory", () => {
  const openWith = async (files: EpubParts["files"] = {}): Promise<string> =>
    openKnown(fileOf(makeEpub({ files })));

  it.each(["META-INF/container.xml", "META-INF/encryption.xml", "OEBPS/book.opf"])(
    "is refused by the size of its %s",
    async (path) => {
      const tooLong = " ".repeat(EPUB_LIMITS.documentBytes + 1);
      expect(await openWith({ [path]: tooLong })).toBe("READER_FILE_TOO_LARGE");
    },
  );

  it("is refused by the path of its package document, which every other path would repeat", async () => {
    const path = "a/".repeat(30_000);
    const container = `<rootfile full-path="${path}"/>`;
    expect(await openWith({ "META-INF/container.xml": container })).toBe("READER_FILE_TOO_LARGE");
  });
});

describe("a book that is not as it should be", () => {
  const openMade = async (parts: EpubParts): Promise<string> =>
    openKnown(fileOf(makeEpub({ metadata: "<dc:title>The sea</dc:title>", ...parts })));

  it("opens when only its fonts are scrambled", async () => {
    const encryption = `<encryption><EncryptedData>
      <EncryptionMethod Algorithm="http://www.idpf.org/2008/embedding"/></EncryptedData></encryption>`;
    expect(await openMade({ files: { "META-INF/encryption.xml": encryption } })).toBe("The sea");
  });

  it.each([
    ["its container names no package document", "META-INF/container.xml", "<container/>"],
    [
      "its container leads out of the book",
      "META-INF/container.xml",
      '<rootfile full-path="https://example.com/a"/>',
    ],
    ["its package document names no chapter", "OEBPS/book.opf", "<package/>"],
    [
      "none of its chapters is there",
      "OEBPS/book.opf",
      '<manifest><item id="a" href="a.xhtml"/></manifest><spine><itemref idref="a"/></spine>',
    ],
  ])("is damaged when %s", async (_, path, content) => {
    expect(await openMade({ files: { [path]: content } })).toBe("READER_FILE_DAMAGED");
  });

  it("leaves out a chapter that is missing or named again, and gives the others", async () => {
    const book = makeEpub({
      files: {
        "OEBPS/book.opf": `<manifest><item id="a" href="a.xhtml"/><item id="one" href="one.xhtml"/></manifest>
          <spine><itemref idref="a"/><itemref idref="nowhere"/><itemref idref="one"/><itemref idref="one"/></spine>`,
      },
    });
    const { chapterCount } = valueOf(await epubOpener.open(fileOf(book)), "the book");
    expect(chapterCount).toBe(1);
  });

  it("opens the hostile sample, and takes no picture from outside for its cover", async () => {
    const book: Publication = valueOf(await epubOpener.open(sample("hostile")), "the hostile book");
    expect(book.cover).toBeUndefined();
  });
});
