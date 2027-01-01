import * as fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type Bytes,
  charactersOf,
  type PageRoom,
  type Picture,
  type Publication,
  type Result,
} from "@app/core/contracts";
import { OPENER_KIT, valueOf } from "@app/core/contracts/kit";
import { fileOf, followInOneThread, makeNoise, outlineOf } from "@app/engines/books/kit";
import { makeChm, makeFb2, readBook, readDjvu } from "@app/samples";
import { engineDjvu } from "./module.ts";
import { djvuOpener } from "./opener.ts";
import { followOrder } from "./worker/follow-order.ts";

const { opens } = engineDjvu;
if (opens === undefined) throw new Error("The manifest names no opener.");
const InOneThread = followInOneThread(() => followOrder);

beforeEach(() => {
  vi.stubGlobal("Worker", InOneThread);
});

afterEach(() => {
  vi.unstubAllGlobals();
  const { running } = InOneThread;
  InOneThread.running = 0;
  expect(running, "workers that nobody ended").toBe(0);
});

const BOOK = readDjvu();
const ROOM: PageRoom = { width: 1000, height: 1000 };
/** The colours of the book: the paper and the two inks of page 1, and the halves of the photo. */
const PAPER = [250, 240, 200];
const [RED, INK] = [
  [180, 30, 30],
  [20, 20, 60],
];
const [BLUE, ORANGE] = [
  [40, 80, 200],
  [240, 150, 40],
];
const [BLACK, WHITE] = [
  [0, 0, 0],
  [255, 255, 255],
];

describe("the opener of DjVu", () => {
  it.each(OPENER_KIT)("$promise", ({ run }) =>
    run({
      opens,
      sound: fileOf(BOOK),
      large: fileOf(Uint8Array.from([...BOOK, ...makeNoise(300 * 1024)])),
      damaged: fileOf(BOOK.slice(0, 60)),
      foreign: [
        fileOf(readBook("alice")),
        fileOf(makeChm()),
        fileOf(new TextEncoder().encode(makeFb2({}))),
      ],
    }),
  );
});

const open = async (bytes: Bytes = BOOK): Promise<Publication> =>
  valueOf(await djvuOpener.open(fileOf(bytes)), "the book");

/** A drawn page, and the colour of each of its points, counted from the upper left corner. */
interface Drawn extends PageRoom {
  readonly at: (x: number, y: number) => readonly number[];
}

async function readPng({ bytes, mediaType }: Picture): Promise<Drawn> {
  expect(mediaType).toBe("image/png");
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  const [width, height, length] = [16, 20, 33].map((at) => view.getUint32(at));
  const parts = bytes[25] === 0 ? 1 : 3;
  const rows = await inflate(bytes.subarray(41, 41 + (length ?? 0)));
  const at = (x: number, y: number): readonly number[] => {
    const from = y * ((width ?? 0) * parts + 1) + 1 + x * parts;
    return [0, 1, 2].map((part) => rows[from + Math.min(part, parts - 1)] ?? -1);
  };
  return { width: width ?? 0, height: height ?? 0, at };
}

async function inflate(packed: Bytes): Promise<Bytes> {
  const rows = new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(rows).arrayBuffer());
}

const draw = async (
  { fixedPages }: Publication,
  page: number,
  room = ROOM,
): Promise<Result<Picture>> => {
  if (fixedPages === undefined) throw new Error("The book has no pages of its own.");
  return fixedPages.draw(page, room);
};

const drawOne = async (page: number, room?: PageRoom): Promise<Drawn> => {
  const book = await open();
  const drawn = await readPng(valueOf(await draw(book, page, room), "the page"));
  book.close();
  return drawn;
};

/** Waves give a colour back nearly, and not to the last step. */
const expectNear = (colour: readonly number[], wanted: readonly number[] | undefined): void => {
  const far = colour.map((part, index) => Math.abs(part - (wanted?.[index] ?? -99)));
  expect(Math.max(...far), `${String(colour)} for ${String(wanted)}`).toBeLessThan(8);
};

describe("a page", () => {
  it("has its paper, and each letter in its colour", async () => {
    const page = await drawOne(0);
    expect(page).toMatchObject({ width: 240, height: 320 });
    expectNear(page.at(2, 2), PAPER);
    expect(page.at(30, 70)).toEqual(RED); // the first sign of the first line is a block
    expectNear(page.at(56, 70), PAPER); // the second one is a frame: its middle is empty
    expect(page.at(49, 70)).toEqual(RED);
    expect(page.at(80, 110)).toEqual(INK); // the third one of the second line is a block again
  });

  it("is black on white when nothing else is said", async () => {
    const page = await drawOne(2);
    expect([page.at(2, 2), page.at(30, 70), page.at(56, 70)]).toEqual([WHITE, BLACK, WHITE]);
  });

  it("is turned when it lay on its side", async () => {
    const page = await drawOne(1);
    expect(page).toMatchObject({ width: 320, height: 240 });
    expectNear(page.at(160, 20), ORANGE);
    expectNear(page.at(160, 220), BLUE);
  });

  it.each([
    [0, { width: 60, height: 500 }, { width: 60, height: 80 }],
    [1, { width: 40, height: 40 }, { width: 40, height: 30 }],
    [2, { width: 100, height: 100 }, { width: 75, height: 100 }],
  ])("%i is drawn as large as its room", async (number, room, size) => {
    const page = await drawOne(number, room);
    expect(page).toMatchObject(size);
    const far = (share: number, of: number): number => Math.floor(share * of);
    const middle = page.at(far(0.145, size.width), far(0.22, size.height));
    const colours = [RED, ORANGE, BLACK];
    expectNear(middle, colours[number]);
  });

  it("shows half of a letter at its edge as half of its ink", async () => {
    const page = await drawOne(2, { width: 72, height: 96 });
    const shades = new Set(Array.from({ length: 72 }, (_, x) => page.at(x, 21)[0] ?? 0));
    expect(Math.min(...shades)).toBe(0);
    expect([...shades].some((shade) => shade > 40 && shade < 215)).toBe(true);
  });
});

describe("a book", () => {
  it("says its title, its authors and its contents", async () => {
    const book = await open();
    expect(book).toMatchObject({
      ...{ format: "djvu", title: "The sea", authors: ["Mira Hill", "Ivo Penev"] },
      chapterCount: 3,
    });
    const { contents } = await outlineOf(book);
    expect(contents.map(({ title, depth, chapter }) => [title, depth, chapter])).toEqual([
      ["One", 0, 0],
      ["The storm", 1, 1],
      ["Two", 0, 2],
    ]);
    book.close();
  });

  it("has the text behind its pages, in paragraphs", async () => {
    const book = await open();
    const pages = [0, 1, 2].map(async (page) => {
      const { html } = valueOf(await book.loadChapter(page), "the page");
      return [...html.matchAll(/<p[^>]*>([^<]*)/g)].map(([, text]) => text);
    });
    expect(await Promise.all(pages)).toEqual([
      ["The lighthouse was dark.", "It was late."],
      [],
      ["Море и небе.", "Край."],
    ]);
    book.close();
  });

  it("draws nothing once it is closed, and no page that it does not have", async () => {
    const book = await open();
    await expect(draw(book, 3)).rejects.toThrow("3 pages and no 3");
    await expect(book.loadPicture("x")).rejects.toThrow("no picture");
    book.close();
    await expect(draw(book, 0)).rejects.toThrow("closed");
  });
});

/** The book with other bytes at a place, which is found by the name of a chunk. */
const change = (name: string, skip: number, ...bytes: number[]): Bytes => {
  const changed = BOOK.slice();
  changed.set(bytes, charactersOf(BOOK).indexOf(name) + 8 + skip);
  return changed;
};

describe("a file that is not as it should be", () => {
  it("is refused when its pages lie in files of their own", async () => {
    const opened = await djvuOpener.open(fileOf(change("DIRM", 0, 1)));
    expect(opened).toMatchObject({ error: { code: "READER_FILE_NOT_UNPACKED" } });
  });

  it.each([
    ["no size", change("INFO", 0, 0, 0), "READER_FILE_DAMAGED"],
    ["too many points", change("INFO", 0, 255, 255, 255, 255), "READER_FILE_TOO_LARGE"],
    ["broken letters", change("Sjbz", 0, 0, 0, 0, 0, 0, 0, 0), "READER_FILE_DAMAGED"],
    ["a foreign layer", change("BG44", -8, 0x42, 0x47, 0x6a, 0x70), "READER_FILE_NOT_UNPACKED"],
  ])("tells a page with %s", async (_, bytes, code) => {
    const book = await open(bytes);
    expect(await draw(book, 0)).toMatchObject({ error: { code } });
    book.close();
  });

  it("is never followed without an end, whatever a byte says", async () => {
    await fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.nat(BOOK.length - 1), fc.nat(255)), { minLength: 1, maxLength: 4 }),
        async (changes) => {
          const broken = BOOK.slice();
          for (const [at, byte] of changes) broken[at] = byte;
          const opened = await djvuOpener.open(fileOf(broken));
          if (!opened.ok) return;
          const pages = Array.from({ length: Math.min(3, opened.value.chapterCount) }, (_, p) => p);
          await Promise.all(pages.map((page) => opened.value.loadChapter(page)));
          const room = { width: 100, height: 100 };
          await Promise.all(pages.map((page) => draw(opened.value, page, room)));
          opened.value.close();
        },
      ),
      { numRuns: 150 },
    );
  }, 60_000);
});
