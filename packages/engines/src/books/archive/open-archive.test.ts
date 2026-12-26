import { describe, expect, it } from "vitest";
import type { BookFile, Bytes } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { makeCrowdedBook, makeOversizedBook, packBook, readBook } from "@app/samples";
import { type Archive, openArchive } from "./open-archive.ts";
import { ARCHIVE_LIMITS, MOST_TEXT_BYTES } from "./limits.ts";
import { fileOf, findListLine, makeNoise, packFiles, watchFile } from "../test/files.ts";

const MEGABYTE = 1024 * 1024;
/** Packs a small book, and what else is given. */
const makeBook = ({ files = {} }: { files?: Readonly<Record<string, string | Bytes>> } = {}) =>
  packFiles({
    "META-INF/container.xml": "<container/>",
    "OEBPS/book.opf": "<package/>",
    "OEBPS/one.xhtml": "<p>Once there was a sea.</p>",
    ...files,
  });
const open = async (book: Bytes): Promise<Archive> =>
  valueOf(await openArchive(fileOf(book)), "the archive");

/** Finds the code of a failure, or says that there was none. */
const codeOf = (result: Awaited<ReturnType<typeof openArchive>>): string =>
  result.ok ? "opened" : result.error.code;

describe("an archive within the limits", () => {
  it("says which files it has, and unpacks one at a time", async () => {
    const archive = await open(makeBook({ files: { "a/b.txt": "море" } }));
    expect(archive.find("a/b.txt")).toBe("a/b.txt");
    const bytes = valueOf(await archive.read("a/b.txt"), "the file");
    expect(new TextDecoder().decode(bytes)).toBe("море");
  });

  it("finds a file by its own path before one that only has other capitals, and else the first of these", async () => {
    const archive = await open(makeBook({ files: { "A.txt": "1", "a.txt": "2" } }));
    const found = ["a.txt", "A.txt", "a.TXT"].map(archive.find);
    expect(found).toEqual(["a.txt", "A.txt", "A.txt"]);
  });

  it("answers for a missing file with damage", async () => {
    const archive = await open(makeBook());
    expect(archive.find("no.txt")).toBeUndefined();
    expect(await archive.read("no.txt")).toMatchObject({
      ok: false,
      error: { code: "READER_FILE_DAMAGED" },
    });
  });

  it("opens with words behind its end, which some shops add", async () => {
    const book = makeBook();
    const longer = new Uint8Array(book.length + 20).fill(32);
    longer.set(book);
    expect((await open(longer)).find("OEBPS/book.opf")).toBeDefined();
  });

  it("is damaged, and not too large, when it ends before its list, as an unfinished download does", async () => {
    const book = makeBook({ files: { "OEBPS/sea.png": makeNoise(300_000) } });
    const listBytes = 150_000; // more than the 128 KB in which the end is looked for, and less than the file
    const cut = fileOf(book.slice(0, 200_000));
    const refused = await openArchive(cut, { ...ARCHIVE_LIMITS, listBytes });
    expect(codeOf(refused)).toBe("READER_FILE_DAMAGED");
  });

  it("answers for a file with damage when it is packed in a way that the standard forbids", async () => {
    const book = makeBook();
    findListLine(book, "OEBPS/one.xhtml").setUint16(10, 9, true); // how it is packed: 9 is Deflate64
    const archive = await open(book);
    expect(await archive.read("OEBPS/one.xhtml")).toMatchObject({
      ok: false,
      error: { code: "READER_FILE_DAMAGED" },
    });
    expect(await archive.read("OEBPS/book.opf")).toMatchObject({ ok: true });
  });

  it("is locked when one of its files asks for a password", async () => {
    const book = makeBook();
    findListLine(book, "OEBPS/one.xhtml").setUint16(8, 1, true); // the flags, of which the first says "encrypted"
    expect(codeOf(await openArchive(fileOf(book)))).toBe("READER_FILE_LOCKED");
  });
});

describe("an archive over a limit", () => {
  it("is refused by the size of the file, before anything is read, and one of just this size opens", async () => {
    const file = watchFile(fileOf(makeBook()));
    const refused = await openArchive(file, { ...ARCHIVE_LIMITS, fileBytes: file.size - 1 });
    expect(codeOf(refused)).toBe("READER_FILE_TOO_LARGE");
    expect(file.parts).toEqual([]);
    const limits = { ...ARCHIVE_LIMITS, fileBytes: file.size };
    expect(codeOf(await openArchive(file, limits))).toBe("opened");
  });

  it("is refused by the number of its files, and one with just as many opens", async () => {
    const { fileCount } = ARCHIVE_LIMITS;
    expect(codeOf(await openArchive(fileOf(makeCrowdedBook(fileCount + 1))))).toBe(
      "READER_FILE_TOO_LARGE",
    );
    expect(codeOf(await openArchive(fileOf(makeCrowdedBook(fileCount))))).toBe("opened");
  });

  it("is refused by the number of its files also when only folders are too many", async () => {
    const files = { "a/": "", "b/": "", "c/": "" };
    const book = fileOf(makeBook({ files }));
    const all = 7; // the mark in front, the container, the package document, the chapter and the folders
    expect(codeOf(await openArchive(book, { ...ARCHIVE_LIMITS, fileCount: all }))).toBe("opened");
    const refused = await openArchive(book, { ...ARCHIVE_LIMITS, fileCount: all - 1 });
    expect(codeOf(refused)).toBe("READER_FILE_TOO_LARGE");
  });

  it("is refused by the size of its list, before that is read", async () => {
    // Longer than the 64 KB in which every list is looked for first: 100 files with long names.
    const names = Array.from({ length: 100 }, (_, index) => `${String(index)}${"-".repeat(1000)}`);
    const book = makeBook({ files: Object.fromEntries(names.map((name) => [name, ""])) });
    const listBytes = new DataView(book.buffer).getUint32(book.length - 10, true); // it stands near the end of a ZIP
    const file = watchFile(fileOf(book));
    const refused = await openArchive(file, { ...ARCHIVE_LIMITS, listBytes: listBytes - 1 });
    expect(codeOf(refused)).toBe("READER_FILE_TOO_LARGE");
    expect(Math.max(...file.parts.map(({ length }) => length))).toBeLessThan(listBytes);
    expect(codeOf(await openArchive(file, { ...ARCHIVE_LIMITS, listBytes }))).toBe("opened");
  });

  it("is refused by the size of one file before that is unpacked, and one of just this size opens", async () => {
    const { unpackedBytesOfOne } = ARCHIVE_LIMITS;
    const book = watchFile(fileOf(makeOversizedBook({ unpackedBytes: unpackedBytesOfOne + 1 })));
    expect(codeOf(await openArchive(book))).toBe("READER_FILE_TOO_LARGE");
    // Only the end of the archive was fetched, where its list is: at most 64 KB and a few bytes.
    const firstByte = Math.min(...book.parts.map(({ from }) => from));
    expect(firstByte).toBeGreaterThan(book.size - 66_000);
    const allowed = fileOf(makeOversizedBook({ unpackedBytes: unpackedBytesOfOne }));
    expect(codeOf(await openArchive(allowed))).toBe("opened");
  });

  it("is refused by the size of all its files together", async () => {
    const content = new Uint8Array(600);
    const files = new Map([
      ["a.txt", content],
      ["b.txt", content],
    ]);
    const book = fileOf(packBook(files));
    const unpackedBytes = 1220; // both, and the 20 of the media type in front
    expect(codeOf(await openArchive(book, { ...ARCHIVE_LIMITS, unpackedBytes }))).toBe("opened");
    const refused = await openArchive(book, {
      ...ARCHIVE_LIMITS,
      unpackedBytes: unpackedBytes - 1,
    });
    expect(codeOf(refused)).toBe("READER_FILE_TOO_LARGE");
  });

  it("unpacks no file that has more than was asked for", async () => {
    const archive = await open(makeBook({ files: { "a.txt": "waves" } }));
    expect(await archive.read("a.txt", 5)).toMatchObject({ ok: true });
    expect(await archive.read("a.txt", 4)).toMatchObject({
      ok: false,
      error: { code: "READER_FILE_TOO_LARGE" },
    });
  });

  it("has the limits of docs/adr/003-where-the-files-of-books-lie.md", () => {
    expect(ARCHIVE_LIMITS).toEqual({
      fileBytes: 300 * MEGABYTE,
      fileCount: 10_000,
      unpackedBytesOfOne: 100 * MEGABYTE,
      unpackedBytes: 1024 * MEGABYTE,
      listBytes: 5 * MEGABYTE,
    });
    expect(MOST_TEXT_BYTES).toBe(16 * MEGABYTE);
  });
});

describe("an archive that lies about its size", () => {
  it("is stopped after a small part of the file, however much is packed there", async () => {
    const path = "OEBPS/sea.png";
    const book = makeBook({ files: { [path]: makeNoise(5 * MEGABYTE) } });
    findListLine(book, path).setUint32(24, 1000, true); // the size that it claims to have
    const file = watchFile(fileOf(book));
    const archive = valueOf(await openArchive(file), "the archive");
    file.parts.length = 0;
    expect(await archive.read(path)).toMatchObject({
      ok: false,
      error: { code: "READER_FILE_DAMAGED" },
    });
    const bytesRead = file.parts.reduce((sum, { length }) => sum + length, 0);
    // It reads one or two megabytes ahead of what it unpacks.
    expect(bytesRead).toBeLessThan(book.length / 2);
  });
});

describe("a file that cannot be read any more", () => {
  it("is a failure of its own, before and after it was opened", async () => {
    const book = fileOf(readBook("magi"));
    let isGone = false;
    const file: BookFile = {
      size: book.size,
      read: (from, to) =>
        isGone
          ? Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } })
          : book.read(from, to),
    };
    const archive = valueOf(await openArchive(file), "the archive");
    isGone = true;
    const failure = { ok: false, error: { code: "STORAGE_BLOCKED" } };
    expect(await archive.read("META-INF/container.xml")).toEqual(failure);
    expect(await openArchive(file)).toEqual(failure);
  });
});
