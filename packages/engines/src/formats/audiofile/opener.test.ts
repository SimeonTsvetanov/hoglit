// What the engine reads out of recordings, and how it makes one book of several files. The files are made here.
import { type BookFile, type Bytes, FIRST_BYTES, type NamedFile } from "@app/core/contracts";
import { assertFails, valueOf } from "@app/core/contracts/kit";
import { type MadeSound, makeMp3, makeWav, packZip } from "@app/samples";
import { describe, expect, it, vi } from "vitest";
import { knowsSound } from "./knows-sound.ts";
import { soundOpener } from "./opener.ts";
import { makeM4b } from "./test/m4b-file.ts";

function fileOf(name: string, bytes: Bytes) {
  const read = vi.fn((from: number, to: number) =>
    Promise.resolve({ ok: true, value: bytes.slice(from, to) } as const),
  );
  return { name, size: bytes.length, read } satisfies NamedFile;
}

const mp3 = (name: string, sound: Partial<MadeSound> = {}): NamedFile =>
  fileOf(name, makeMp3({ seconds: 10, ...sound }));

const open = async (file: BookFile) => valueOf(await soundOpener.open(file));

/** Gathers files, checks that each result is known as a recording, and opens them. */
async function openTogether(...files: readonly NamedFile[]) {
  const books = await soundOpener.gather(files);
  return Promise.all(
    books.map(async ({ file, madeOf }) => {
      expect(knowsSound(valueOf(await file.read(0, FIRST_BYTES)))).toBe(true);
      return { name: file.name, count: madeOf.length, ...(await open(file)) };
    }),
  );
}

const zipOf = (files: Readonly<Record<string, Bytes>>): Bytes =>
  packZip(new Map(Object.entries(files)));

const titlesOf = ({ recording }: Awaited<ReturnType<typeof open>>) =>
  recording.chapters.map(({ title }) => title);

describe("one file", () => {
  it("says its title, author, chapters, length and cover", async () => {
    const picture = Uint8Array.of(0x89, 0x50, 0x4e, 0x47);
    const chapters = [
      { title: "Down the Rabbit-Hole", startsAt: 0 },
      { title: "The Pool of Tears", startsAt: 25.5 },
    ];
    const file = fileOf(
      "x.mp3",
      makeMp3({ seconds: 60, title: "Alice", author: "Lewis Carroll", chapters, picture }),
    );
    const book = await open(file);
    expect(book).toMatchObject({ format: "mp3", title: "Alice", authors: ["Lewis Carroll"] });
    expect(book.recording.chapters).toEqual(chapters);
    expect(book.recording.seconds).toBeCloseTo(60, 0);
    expect(book.recording.parts).toEqual([
      { from: 0, to: file.size, mediaType: "audio/mpeg", seconds: book.recording.seconds },
    ]);
    expect(book.cover).toEqual({ bytes: picture, mediaType: "image/png" });
  });

  it("is an M4B whose chapters stand in its list", async () => {
    const chapters = [
      { title: "Първа глава", startsAt: 0 },
      { title: "Втора глава", startsAt: 300 },
    ];
    const book = await open(fileOf("x.m4b", makeM4b({ seconds: 900, title: "Дворът", chapters })));
    expect(book).toMatchObject({ format: "m4b", title: "Дворът" });
    expect(book.recording.seconds).toBe(900);
    expect(book.recording.chapters).toEqual(chapters);
  });

  it("is a WAV, which says nothing about itself", async () => {
    const book = await open(fileOf("x.wav", makeWav(3)));
    expect(book).toMatchObject({ format: "wav", title: "", authors: [], cover: undefined });
    expect(book.recording).toMatchObject({ seconds: 3, chapters: [] });
  });

  it("is read at its beginning and not whole", async () => {
    const long = fileOf("x.mp3", makeMp3({ seconds: 3600, title: "Alice" }));
    await open(long);
    const read = long.read.mock.calls.reduce(
      (sum, [from, to]) => sum + Math.min(to, long.size) - from,
      0,
    );
    expect(read).toBeLessThan(long.size / 10);
  });

  it("is refused when it only begins like a sound", async () => {
    const bytes = new TextEncoder().encode(`fLaC${"noise".repeat(100)}`);
    assertFails(await soundOpener.open(fileOf("x.flac", bytes)), "READER_FILE_DAMAGED");
  });
});

describe("files that were chosen together", () => {
  it("are one book in the order of their tracks, whatever they are called", async () => {
    const [book, ...others] = await openTogether(
      mp3("b.mp3", { album: "Alice", author: "Lewis Carroll", title: "One", track: 1 }),
      mp3("a.mp3", { album: "Alice", title: "Two", track: 2, seconds: 20 }),
    );
    expect(others).toEqual([]);
    expect(book).toMatchObject({ title: "Alice", authors: ["Lewis Carroll"], count: 2 });
    if (book === undefined) return;
    expect(titlesOf(book)).toEqual(["One", "Two"]);
    const [first, second] = book.recording.parts;
    expect(book.recording.chapters[1]?.startsAt).toBe(first?.seconds);
    expect(second?.from).toBe(first?.to);
  });

  it("are ordered by their names when they have no tracks, 2 before 10, and take their name from them", async () => {
    const [book] = await openTogether(mp3("Alice 10.mp3"), mp3("Alice 2.mp3"), mp3("Alice 1.mp3"));
    expect(book).toMatchObject({ name: "Alice", title: "" });
    expect(book && titlesOf(book)).toEqual(["Alice 1", "Alice 2", "Alice 10"]);
  });

  it("are a chapter each when their marks together are too many", async () => {
    const marks = Array.from({ length: 2_600 }, (_, at) => ({ title: "x", startsAt: at / 300 }));
    const [book] = await openTogether(
      mp3("1.mp3", { chapters: marks }),
      mp3("2.mp3", { chapters: marks }),
    );
    expect(book && titlesOf(book)).toEqual(["1", "2"]);
  });

  it("are two books when they name two", async () => {
    const books = await openTogether(
      mp3("1.mp3", { album: "Alice" }),
      mp3("2.mp3", { album: "Walden" }),
      mp3("3.mp3", { album: "Alice" }),
    );
    expect(books.map(({ title, count }) => [title, count])).toEqual([
      ["Alice", 2],
      ["Walden", 1],
    ]);
  });

  it("are a book for each folder when they name none, and one book across folders when they name it", async () => {
    const books = await openTogether(
      { ...mp3("1.mp3"), folder: "Walden" },
      { ...mp3("1.mp3"), folder: "Alice" },
      { ...mp3("2.mp3", { seconds: 11 }), folder: "Walden" },
      { ...mp3("3.mp3", { album: "Emma", track: 1 }), folder: "Emma/1" },
      { ...mp3("3.mp3", { album: "Emma", track: 2 }), folder: "Emma/2" },
    );
    expect(books.map(({ count }) => count)).toEqual([2, 1, 2]);
  });

  it("make the same bytes each time, so that the book is found again", async () => {
    const files = [mp3("1.mp3"), mp3("2.mp3", { seconds: 11 })];
    const bytesOf = async (given: readonly NamedFile[]) => {
      const [book] = await soundOpener.gather(given);
      return book && valueOf(await book.file.read(0, book.file.size));
    };
    expect(await bytesOf(files)).toEqual(await bytesOf(files.toReversed()));
  });
});

describe("a ZIP", () => {
  it("of sounds is one book, with the picture beside them as its cover", async () => {
    const picture = Uint8Array.of(1, 2, 3);
    const zip = zipOf({
      "Alice/02.mp3": makeMp3({ seconds: 5, title: "Two" }),
      "Alice/01.mp3": makeMp3({ seconds: 5, title: "One" }),
      "Alice/cover.jpg": picture,
    });
    const [book] = await openTogether(fileOf("Alice.zip", zip));
    expect(book && titlesOf(book)).toEqual(["One", "Two"]);
    expect(book).toMatchObject({
      name: "Alice.zip",
      cover: { bytes: picture, mediaType: "image/jpeg" },
    });
  });

  it("that is cut off is damaged", async () => {
    const zip = zipOf({ "01.mp3": makeMp3({ seconds: 5 }) }).slice(0, 400);
    const [book] = await soundOpener.gather([fileOf("Alice.zip", zip)]);
    expect(book?.madeOf).toHaveLength(1);
    if (book) assertFails(await soundOpener.open(book.file), "READER_FILE_DAMAGED");
  });
});
