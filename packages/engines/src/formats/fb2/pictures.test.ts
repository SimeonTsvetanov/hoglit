import { describe, expect, it } from "vitest";
import { valueOf } from "@app/core/contracts/kit";
import { chapterOf, fileOf, makeNoise, watchFile } from "@app/engines/books/kit";
import { makeFb2 } from "@app/samples";
import { fb2Opener } from "./opener.ts";
import { openParts } from "./test/open-fb2.ts";

const PNG_MARK = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const png = (rest: Uint8Array = Uint8Array.of(1)): Uint8Array => {
  const bytes = new Uint8Array(PNG_MARK.length + rest.length);
  bytes.set(PNG_MARK);
  bytes.set(rest, PNG_MARK.length);
  return bytes;
};
const COVER = '<coverpage><image l:href="#c"/></coverpage>';

describe("a picture", () => {
  it("has the bytes that were written, also when it is longer than what is read at once", async () => {
    const bytes = png(makeNoise(1_500_000));
    const bodies = '<body><section><image l:href="#b"/></section></body>';
    const pictures = {
      a: { bytes: png(), mediaType: "image/png" },
      b: { bytes, mediaType: "application/octet-stream" },
    };
    const book = await openParts({ bodies, pictures });
    expect((await chapterOf(book)).html).toContain('data-picture="p1"');
    expect(valueOf(await book.loadPicture("p1"), "the picture")).toEqual({
      bytes,
      mediaType: "image/png",
    });
  });

  it.each([
    ["is missing", {}],
    ["is no base64", { c: { bytes: new Uint8Array(), mediaType: "image/png" } }],
    ["is no picture", { c: { bytes: Uint8Array.of(1, 2, 3), mediaType: "text/plain" } }],
  ])("on the cover is damage when it %s", async (_, pictures) => {
    const book = await openParts({ info: COVER, pictures });
    expect(await book.loadPicture("cover")).toMatchObject({
      ok: false,
      error: { code: "READER_FILE_DAMAGED" },
    });
  });

  it("is not looked for as long as no chapter shows one", async () => {
    const pictures = { a: { bytes: png(makeNoise(2_000_000)), mediaType: "image/png" } };
    const file = watchFile(fileOf(new TextEncoder().encode(makeFb2({ pictures }))));
    const book = valueOf(await fb2Opener.open(file), "the book");
    await book.countOutline();
    const read = file.parts.reduce((sum, { length }) => sum + length, 0);
    expect(read).toBeLessThan(file.size / 2);
  });
});
