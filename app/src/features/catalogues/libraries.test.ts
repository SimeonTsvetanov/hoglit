// Which files of a library make a book.
import { expect, it } from "vitest";
import type { FreeBook } from "./free-book.ts";
import { canBring, findFiles } from "./libraries.ts";

const RECORDING: FreeBook = {
  id: "sea_librivox",
  medium: "audio",
  title: "The Sea: a tale?",
  author: "Ada Lee",
  language: "en",
  much: 60,
  topics: [],
};
const TEXT: FreeBook = { ...RECORDING, id: "7", medium: "text" };

const chapter = (name: string, format = "64Kbps MP3"): object => ({ name, format, size: "10" });

/** Asks for the files of the recording, where archive.org answers so. */
const filesOf = (
  body: unknown,
  { status = 200, bringsFromAnywhere = true } = {},
): ReturnType<typeof findFiles> =>
  findFiles(RECORDING, {
    bringsFromAnywhere,
    look: () => Promise.resolve({ ok: true, value: { status, body } }),
  });

it("knows the file of a text without asking, under a name that every system takes", async () => {
  const look = (): never => {
    throw new Error("Nobody is to be asked.");
  };
  expect(await findFiles(TEXT, { look, bringsFromAnywhere: true })).toEqual({
    ok: true,
    value: [
      { address: "https://www.gutenberg.org/ebooks/7.epub3.images", name: "The Sea a tale.epub" },
    ],
  });
});

it("takes the one file with all chapters", async () => {
  const files = [chapter("1.mp3"), chapter("The Sea.m4b", "LibriVox Apple Audiobook")];
  expect(await filesOf({ files })).toEqual({
    ok: true,
    value: [
      {
        name: "The Sea.m4b",
        size: 10,
        address: "https://archive.org/download/sea_librivox/The%20Sea.m4b",
      },
    ],
  });
});

it("asks at the address for pages of other sites where the browser brings the file", async () => {
  const found = await filesOf({ files: [chapter("The Sea.m4b")] }, { bringsFromAnywhere: false });
  expect(found.ok && found.value.map(({ address }) => address)).toEqual([
    "https://archive.org/cors/sea_librivox/The%20Sea.m4b",
  ]);
});

it("takes the chapters in the size for speech when there are several files or none", async () => {
  const files = [
    chapter("1_64kb.mp3"),
    chapter("1.mp3", "128Kbps MP3"),
    chapter("2_64kb.mp3"),
    chapter("a.m4b", "x"),
    chapter("b.m4b", "x"),
  ];
  const found = await filesOf({ files });
  expect(found.ok && found.value.map(({ name }) => name)).toEqual(["1_64kb.mp3", "2_64kb.mp3"]);
});

it.each([undefined, {}, { files: "none" }, { files: [null, { name: 4 }] }])(
  "says that the library does not answer well to %j",
  async (body) => {
    expect(await filesOf(body)).toEqual({ ok: false, error: { code: "SERVER_BUSY" } });
  },
);

it("brings a text only where files come from anywhere", () => {
  expect(canBring(TEXT, { bringsFromAnywhere: false })).toBe(false);
  expect(canBring(TEXT, { bringsFromAnywhere: true })).toBe(true);
  expect(canBring(RECORDING, { bringsFromAnywhere: false })).toBe(true);
});
