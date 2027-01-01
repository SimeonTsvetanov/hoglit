import * as fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Bytes, Publication } from "@app/core/contracts";
import { OPENER_KIT, type OpenerBench, valueOf } from "@app/core/contracts/kit";
import { fileOf, followInOneThread, outlineOf } from "@app/engines/books/kit";
import { makeFb2, makeMp3, makePage, packOldRar, readBook, readPackedComic } from "@app/samples";
import { COMIC_LIMITS, KEPT_BYTES, PACKED_BYTES } from "./limits.ts";
import { engineComic } from "./module.ts";
import { comicOpener } from "./opener.ts";
import { createFollower } from "./packed/follow-orders.ts";
import { createUnpacker } from "./packed/unpacker.ts";

const { opens } = engineComic;
if (opens === undefined) throw new Error("The manifest names no opener.");
const InOneThread = followInOneThread(createFollower);

beforeEach(() => {
  vi.stubGlobal("Worker", InOneThread);
  vi.stubGlobal("self", { location: { href: "" } }); // the unpacker asks where it lies, as in a real worker
});

afterEach(() => {
  vi.unstubAllGlobals();
  const { running } = InOneThread;
  InOneThread.running = 0;
  expect(running, "workers that nobody ended").toBe(0);
});

const encode = (text: string): Bytes => new TextEncoder().encode(text);
const PAGE = makePage({ width: 20, height: 30, colours: [[200, 60, 60]] });
const OLD_FILES = new Map([
  ["page 10.png", PAGE],
  ["page 2.png", PAGE],
  ["ComicInfo.xml", encode("<ComicInfo><Title>The lighthouse</Title></ComicInfo>")],
]);

const bench = (sound: Bytes): OpenerBench => ({
  opens,
  sound: fileOf(sound),
  large: {
    isReadWholeBecause: "its files can only be reached from the beginning on",
    tooLarge: {
      size: PACKED_BYTES + 1,
      read: (from, to) => Promise.resolve({ ok: true, value: sound.slice(from, to) }),
    },
  },
  damaged: fileOf(sound.slice(0, sound.length - 120)),
  foreign: [
    fileOf(readBook("alice")),
    fileOf(makeMp3({ seconds: 1 })),
    fileOf(encode(makeFb2({}))),
  ],
});

describe.each([
  ["a RAR 5", readPackedComic("plain")],
  ["a solid RAR 5", readPackedComic("solid")],
  ["an old RAR", packOldRar(OLD_FILES)],
  ["a 7z", readPackedComic("seven")],
])("a comic in %s", (_, sound) => {
  it.each(OPENER_KIT)("$promise", ({ run }) => run(bench(sound)));
});

const open = async (bytes: Bytes): Promise<Publication> =>
  valueOf(await comicOpener.open(fileOf(bytes)), "the comic");

const ROOM = { width: 60, height: 180 };
const COLOURS = [
  [200, 60, 60],
  [60, 110, 200],
] as const;

describe.each(["plain", "solid", "seven"] as const)("the packed comic %s", (name) => {
  it("has its title, its chapter, and every page as it was, in whatever order they are asked for", async () => {
    const comic = await open(readPackedComic(name));
    expect(comic).toMatchObject({ title: "The lighthouse", chapterCount: 3 });
    expect((await outlineOf(comic)).contents.map(({ title }) => title)).toContain("2 The storm");
    const whole = makePage({ ...ROOM, colours: COLOURS });
    const last = makePage({ ...ROOM, colours: COLOURS.toReversed() });
    for (const page of [2, 0, 1, 1, 2, 0]) {
      const drawn = valueOf(
        (await comic.fixedPages?.draw(page, ROOM)) ?? drawnByNobody,
        "the page",
      );
      expect(drawn.bytes).toEqual(page === 2 ? last : whole);
    }
    const together = await Promise.all(
      [2, 0, 1].map(async (page) => comic.fixedPages?.draw(page, ROOM)),
    );
    expect(together.every((drawn) => drawn?.ok)).toBe(true);
    comic.close();
  });
});

const drawnByNobody = { ok: false, error: { code: "READER_FILE_DAMAGED" } } as const;

describe("an archive that is no comic for the app", () => {
  it.each([
    ["locked", "READER_FILE_PASSWORD"],
    ["lockedPages", "READER_FILE_PASSWORD"],
    ["lockedSeven", "READER_FILE_PASSWORD"],
    ["noPage", "READER_FILE_NOT_UNPACKED"],
  ] as const)("%s is refused with %s", async (name, code) => {
    const opened = await comicOpener.open(fileOf(readPackedComic(name)));
    expect(opened).toMatchObject({ ok: false, error: { code } });
  });

  it("an old solid RAR is refused as one that nobody here can unpack", async () => {
    const opened = await comicOpener.open(fileOf(packOldRar(OLD_FILES, true)));
    expect(opened).toMatchObject({ ok: false, error: { code: "READER_FILE_NOT_UNPACKED" } });
  });
});

describe("an archive that grows without end", () => {
  const unpackerOf = async (keptBytes: number, unpackedBytes = COMIC_LIMITS.unpackedBytes) => {
    const packed = readPackedComic("solid");
    const limits = { ...COMIC_LIMITS, unpackedBytes };
    const unpacker = await createUnpacker(packed.byteLength, limits, keptBytes);
    unpacker.take(0, packed);
    return unpacker;
  };

  it("is refused before anything of it is unpacked", async () => {
    const unpacker = await unpackerOf(KEPT_BYTES, 100);
    const refused = { ok: false, error: { code: "READER_FILE_TOO_LARGE" } };
    expect(unpacker.list()).toMatchObject(refused);
  });

  it("gives every page, in any order, also when nothing on the way is kept", async () => {
    const [keeps, forgets] = [await unpackerOf(KEPT_BYTES), await unpackerOf(0)];
    const paths = valueOf(keeps.list());
    expect(valueOf(forgets.list())).toEqual(paths);
    for (const path of [...paths.toReversed(), ...paths]) {
      const expected = valueOf(await keeps.read(path));
      expect(valueOf(await forgets.read(path))).toEqual(expected);
    }
  });
});

it("answers with a failure when the worker does not come", async () => {
  class Missing {
    onerror: ((event: { readonly preventDefault: () => void }) => void) | undefined;
    postMessage(): void {
      this.onerror?.({ preventDefault: () => undefined });
    }
    terminate(): void {
      this.onerror = undefined;
    }
  }
  vi.stubGlobal("Worker", Missing);
  const opened = await comicOpener.open(fileOf(readPackedComic("plain")));
  expect(opened).toMatchObject({ ok: false, error: { code: "ENGINE_NOT_LOADED" } });
});

it("no damaged archive does harm", async () => {
  const sound = [
    ...(["plain", "solid", "seven"] as const).map(readPackedComic),
    packOldRar(OLD_FILES),
  ];
  await fc.assert(
    fc.property(
      fc.constantFrom(...sound),
      fc.array(fc.tuple(fc.nat(), fc.integer({ min: 0, max: 255 })), { maxLength: 12 }),
      async (comic, changes) => {
        const hurt = comic.slice();
        for (const [at, byte] of changes) hurt[8 + (at % (hurt.length - 8))] = byte;
        const opened = await comicOpener.open(fileOf(hurt));
        if (!opened.ok) {
          expect(opened.error.code).toMatch(/^READER_FILE_/);
          return;
        }
        await opened.value.fixedPages?.draw(0, ROOM);
        opened.value.close();
      },
    ),
    { numRuns: 200 },
  );
}, 60_000);
