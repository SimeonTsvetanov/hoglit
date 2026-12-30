import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Bytes, Publication } from "@app/core/contracts";
import { OPENER_KIT, type OpenerBench, valueOf } from "@app/core/contracts/kit";
import { fileOf, makeNoise, outlineOf, watchFile } from "@app/engines/books/kit";
import {
  makeDocx,
  makeFb2,
  makeMobi,
  makeOdt,
  makeMp3,
  makePage,
  packTar,
  packZip,
  readBook,
} from "@app/samples";
import { MOST_POINTS } from "./limits.ts";
import { engineComic } from "./module.ts";
import { comicOpener } from "./opener.ts";

const { opens } = engineComic;
if (opens === undefined) throw new Error("The manifest names no opener.");

const encode = (text: string): Bytes => new TextEncoder().encode(text);
const PAGE = makePage({ width: 20, height: 30, colours: [[200, 60, 60]] });
const INFO = encode(
  "<ComicInfo><Title>The lighthouse</Title><Series>Sea</Series><Number>2</Number><Writer>Mira Hill, Ivo Penev</Writer>" +
    '<LanguageISO>en</LanguageISO><Pages><Page Image="1" Type="FrontCover"/><Page Image="2" Bookmark="The storm"/></Pages></ComicInfo>',
);

/** Four pages, and what the programs of a Mac put between them. */
const FILES = new Map<string, Bytes>([
  ["page 10.png", PAGE],
  ["page 2.png", PAGE],
  ["__MACOSX/._page 2.png", encode("no picture")],
  ["ComicInfo.xml", INFO],
  ["page 1.png", PAGE],
  ["page 3.PNG", PAGE],
  ["Thumbs.db", encode("no page")],
]);

const large = (): Map<string, Bytes> =>
  new Map([...FILES, ["page 4.png", Uint8Array.from([...PAGE, ...makeNoise(300 * 1024)])]]);

const bench = (sound: Bytes, big: Bytes): OpenerBench => ({
  opens,
  sound: fileOf(sound),
  large: fileOf(big),
  damaged: fileOf(sound.slice(0, 700)),
  foreign: [
    fileOf(readBook("alice")),
    fileOf(makeMp3({ seconds: 1 })),
    fileOf(encode(makeFb2({}))),
    fileOf(makeDocx()),
    fileOf(makeOdt()),
    fileOf(Uint8Array.from(makeMobi({ text: "<p>The sea.</p>" }))),
    fileOf(packZip(new Map([["notes.txt", encode("The sea.")]]))),
    fileOf(packTar(new Map([["notes.txt", encode("The sea.")]]))),
  ],
});

describe.each([
  ["a comic in a ZIP", packZip(FILES), packZip(large())],
  ["a comic in a tar", packTar(FILES), packTar(large())],
])("%s", (_, sound, big) => {
  it.each(OPENER_KIT)("$promise", ({ run }) => run(bench(sound, big)));
});

const open = async (files: ReadonlyMap<string, Bytes>): Promise<Publication> =>
  valueOf(await comicOpener.open(fileOf(packZip(files))), "the comic");

describe("a comic", () => {
  it("says who wrote it, and which page is on its cover", async () => {
    const comic = await open(FILES);
    expect(comic).toMatchObject({
      format: "comic",
      title: "The lighthouse",
      authors: ["Mira Hill", "Ivo Penev"],
      language: "en",
      series: { name: "Sea", number: 2 },
      cover: "p1",
      chapterCount: 4,
    });
    const { contents, chapters } = await outlineOf(comic);
    expect(contents).toMatchObject([{ title: "The storm", chapter: 2, charactersBefore: 0 }]);
    expect(chapters).toEqual(Array(4).fill({ characters: 0, words: 0 }));
  });

  it("opens without a word about itself, and with a note that is damaged", async () => {
    const plain = await open(new Map([["1.png", PAGE]]));
    expect(plain).toMatchObject({ title: "", authors: [], cover: "p0" });
    expect((await outlineOf(plain)).contents).toEqual([]);
    const torn = await open(
      new Map([
        ["ComicInfo.xml", encode("<ComicInfo><Title>The light")],
        ["1.png", PAGE],
      ]),
    );
    expect(torn.chapterCount).toBe(1);
  });

  it("gives each page as it is drawn, whatever its name says", async () => {
    const comic = await open(new Map([["1.jpg", PAGE]]));
    const drawn = await comic.fixedPages?.draw(0, { width: 9, height: 9 });
    expect(drawn).toEqual({ ok: true, value: { bytes: PAGE, mediaType: "image/png" } });
  });

  it("goes from right to left when its file says so", async () => {
    const note = encode("<ComicInfo><Manga>YesAndRightToLeft</Manga></ComicInfo>");
    const manga = await open(
      new Map([
        ["ComicInfo.xml", note],
        ["1.png", PAGE],
      ]),
    );
    expect(manga.fixedPages?.direction).toBe("rtl");
    expect((await open(FILES)).fixedPages?.direction).toBe("ltr");
  });

  it("is opened by reading its list and not its pages", async () => {
    const zip = packZip(large());
    const file = watchFile(fileOf(zip));
    valueOf(await comicOpener.open(file), "the comic");
    const read = file.parts.reduce((sum, { length }) => sum + length, 0);
    expect(read).toBeLessThan(zip.length / 2);
  });
});

describe("a page that cannot be drawn", () => {
  const drawOnly = async (bytes: Bytes) =>
    (await open(new Map([["1.png", bytes]]))).fixedPages?.draw(0, { width: 9, height: 9 });

  it("is damaged when it is no picture", async () => {
    expect(await drawOnly(encode("The sea."))).toMatchObject({
      ok: false,
      error: { code: "READER_FILE_DAMAGED" },
    });
  });

  it("is refused when it would fill the memory", async () => {
    const huge = PAGE.slice();
    new DataView(huge.buffer).setUint32(16, MOST_POINTS); // the width, in the header of a PNG
    expect(await drawOnly(huge)).toMatchObject({
      ok: false,
      error: { code: "READER_FILE_TOO_LARGE" },
    });
  });
});

it("an archive without a page is no comic, and no archive does harm", async () => {
  const none = await comicOpener.open(fileOf(packZip(new Map([["ComicInfo.xml", INFO]]))));
  expect(none).toMatchObject({ ok: false, error: { code: "READER_FILE_NOT_UNPACKED" } });
  const sound = [packZip(FILES), packTar(FILES)] as const;
  await fc.assert(
    fc.property(
      fc.constantFrom(...sound),
      fc.array(fc.tuple(fc.nat(), fc.integer({ min: 0, max: 255 })), { maxLength: 12 }),
      async (comic, changes) => {
        const hurt = comic.slice();
        // Its first byte stays: another one can make it a RAR, which is opened in a worker, and there is none here.
        for (const [at, byte] of changes) hurt[1 + (at % (hurt.length - 1))] = byte;
        const opened = await comicOpener.open(fileOf(hurt));
        if (!opened.ok) expect(opened.error.code).toMatch(/^READER_FILE_/);
        else opened.value.close();
      },
    ),
    { numRuns: 200 },
  );
});
