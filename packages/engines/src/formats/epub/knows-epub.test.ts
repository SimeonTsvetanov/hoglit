import { describe, expect, it } from "vitest";
import type { Bytes } from "@app/core/contracts";
import { FIRST_BYTES } from "@app/core/contracts";
import { ALL_BOOKS, readBook } from "@app/samples";
import { knowsEpub } from "./knows-epub.ts";

const encoder = new TextEncoder();
const firstBytesOf = (book: Bytes): Bytes => book.slice(0, FIRST_BYTES);

/** How a program writes a ZIP. What is left out is the plain way. */
interface WayToWrite {
  /** What stands behind each file: `sizes` as programs write them that do not know them before, with a sign or without. */
  readonly behind?: "nothing" | "sizes" | "sign and sizes";
  /** The length of the further fields that stand between the name of each file and its content. */
  readonly fieldsLength?: number;
}

/** Writes the beginning of a ZIP as programs other than ours do: any file first, and not its list at the end. */
function writeFiles(
  files: Readonly<Record<string, string | Bytes>>,
  { behind = "nothing", fieldsLength = 0 }: WayToWrite = {},
): Bytes {
  const parts = Object.entries(files).map(([path, written]) => {
    const name = encoder.encode(path);
    const content = typeof written === "string" ? encoder.encode(written) : written;
    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04_03_4b_50, true);
    header.setUint16(26, name.length, true);
    header.setUint16(28, fieldsLength, true);
    // The sign, the checksum, the packed size and the size.
    const sizes = new DataView(new ArrayBuffer(16));
    sizes.setUint32(0, 0x08_07_4b_50, true);
    sizes.setUint32(8, content.length, true);
    sizes.setUint32(12, content.length, true);
    if (behind === "nothing") header.setUint32(18, content.length, true);
    else header.setUint16(6, 0b1000, true);
    const from = { nothing: 16, sizes: 4, "sign and sizes": 0 }[behind];
    const tail = new Uint8Array(sizes.buffer).slice(from);
    return [new Uint8Array(header.buffer), name, new Uint8Array(fieldsLength), content, tail];
  });
  return Uint8Array.from(parts.flat().flatMap((part) => [...part]));
}

const CONTAINER = "META-INF/container.xml";
const EPUB_MARK = { mimetype: "application/epub+zip" };
const COVER_FIRST = { "OEBPS/cover.jpg": "waves", [CONTAINER]: "<container/>" };
const BOOK_IN_ZIP = { "a.epub": writeFiles({ ...EPUB_MARK, [CONTAINER]: "<container/>" }) };

describe("knowsEpub", () => {
  it.each(ALL_BOOKS)("knows %s, sound or not", (name) => {
    expect(knowsEpub(firstBytesOf(readBook(name)))).toBe(true);
  });

  it("knows a book by its container when a program has packed the files in another order", () => {
    expect(knowsEpub(writeFiles(COVER_FIRST))).toBe(true);
  });

  it("knows a book that lists its folders, which are empty files, in front of its container", () => {
    expect(knowsEpub(writeFiles({ "META-INF/": "", [CONTAINER]: "<container/>" }))).toBe(true);
  });

  it.each(["sizes", "sign and sizes"] as const)(
    "knows a book that has %s behind its files",
    (behind) => {
      expect(knowsEpub(writeFiles(COVER_FIRST, { behind }))).toBe(true);
    },
  );

  it.each([EPUB_MARK, COVER_FIRST])(
    "knows a book whose files have further fields (%#)",
    (files) => {
      expect(knowsEpub(writeFiles(files, { fieldsLength: 36 }))).toBe(true);
    },
  );

  it("knows a book that has packed its media type, however far away its container is", () => {
    const book = writeFiles({ mimetype: "K,(\u0002", "OEBPS/cover.jpg": "waves" });
    // The checksum of a packed file is that of its letters before they were packed.
    new DataView(book.buffer).setUint32(14, 0x2c_ab_61_6f, true);
    expect(knowsEpub(book)).toBe(true);
  });

  it.each([
    ["a DOCX", writeFiles({ "[Content_Types].xml": "<Types/>", "word/document.xml": "<w/>" })],
    ["an OpenDocument text", writeFiles({ mimetype: "application/vnd.oasis.opendocument.text" })],
    ["a comic in a ZIP", writeFiles({ "001.jpg": "waves" })],
    ["an archive with a book in it", writeFiles(BOOK_IN_ZIP)],
    [
      "an archive with a book in it and its size behind",
      writeFiles(BOOK_IN_ZIP, { behind: "sign and sizes" }),
    ],
    ["a ZIP with the media type in another file", writeFiles({ "a.txt": EPUB_MARK.mimetype })],
    ["an empty ZIP", Uint8Array.from([0x50, 0x4b, 5, 6, ...new Uint8Array(18)])],
    ["a PDF", encoder.encode("%PDF-1.7 application/epub+zip")],
    ["a text that speaks of the format", encoder.encode(`mimetype ${CONTAINER}`)],
    ["an empty file", new Uint8Array()],
  ])("does not know %s", (_, bytes) => {
    expect(knowsEpub(bytes)).toBe(false);
  });

  it("reads a part of a larger memory where that part begins", () => {
    const book = writeFiles(EPUB_MARK);
    const memory = new Uint8Array(book.length + 7);
    memory.set(book, 7);
    expect(knowsEpub(memory.subarray(7))).toBe(true);
  });
});
