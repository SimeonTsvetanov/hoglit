import { expect, it } from "vitest";
import type { Bytes } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { fileOf } from "@app/engines/books/kit";
import { packTar } from "@app/samples";
import { COMIC_LIMITS } from "./limits.ts";
import { openTar } from "./read-tar.ts";

const encode = (text: string): Bytes => new TextEncoder().encode(text);
const LONG = `${"a long folder/".repeat(12)}море.png`;
const FILES = new Map<string, Bytes>([
  ["1.png", encode("one")],
  [LONG, encode("two")],
  ["empty.png", encode("")],
  ["whole.png", new Uint8Array(512).fill(7)],
]);

it("finds each file, also one with a long name, an empty one, and one that fills its blocks", async () => {
  const { paths, read } = valueOf(await openTar(fileOf(packTar(FILES)), COMIC_LIMITS), "the tar");
  expect(paths).toEqual([...FILES.keys()]);
  for (const [path, bytes] of FILES) {
    expect(await read(path)).toEqual({ ok: true, value: bytes });
  }
  expect(await read("none.png")).toMatchObject({
    ok: false,
    error: { code: "READER_FILE_DAMAGED" },
  });
});

it("does not take half a download for a shorter comic", async () => {
  const cut = packTar(FILES).slice(0, 700);
  expect(await openTar(fileOf(cut), COMIC_LIMITS)).toMatchObject({
    error: { code: "READER_FILE_DAMAGED" },
  });
});

it("refuses a tar beyond the limits, and one with a header that says no size", async () => {
  const tar = packTar(FILES);
  const few = { ...COMIC_LIMITS, fileCount: 2 };
  expect(await openTar(fileOf(tar), few)).toMatchObject({
    error: { code: "READER_FILE_TOO_LARGE" },
  });
  const small = { ...COMIC_LIMITS, unpackedBytesOfOne: 100 };
  const { read } = valueOf(await openTar(fileOf(tar), small), "the tar");
  expect(await read("whole.png")).toMatchObject({ error: { code: "READER_FILE_TOO_LARGE" } });
  tar.fill(0x78, 124, 136);
  expect(await openTar(fileOf(tar), COMIC_LIMITS)).toMatchObject({
    error: { code: "READER_FILE_DAMAGED" },
  });
});
