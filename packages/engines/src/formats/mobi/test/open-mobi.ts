// Opens small made-up books, for the tests of this engine.
import type { Bytes, Publication, TextPoint } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { bodyOf, chapterOf, fileOf, outlineOf } from "@app/engines/books/kit";
import { makeMobi, type MobiParts } from "@app/samples";
import { mobiOpener } from "../opener.ts";

/** The beginning of a PNG, which is all that anybody looks at here. */
export const PNG: Bytes = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3);

/** Returns a made-up book as the bytes of a file. */
export const makeBytes = (parts?: MobiParts, newer?: MobiParts): Bytes =>
  Uint8Array.from(makeMobi(parts, newer));

/** Opens a book with these parts. */
export async function openParts(parts: MobiParts, newer?: MobiParts): Promise<Publication> {
  return valueOf(await mobiOpener.open(fileOf(makeBytes(parts, newer))), "the made-up book");
}

/** Returns the lines of the contents, each with its depth and the letter to which it leads. */
export async function contentsOf(book: Publication): Promise<readonly (readonly unknown[])[]> {
  const { contents } = await outlineOf(book);
  return contents.map(({ title, depth, chapter, charactersBefore }) => [
    title,
    depth,
    chapter,
    charactersBefore,
  ]);
}

/** Follows the first link of the first chapter. */
export async function followLink(book: Publication): Promise<TextPoint> {
  const name = /data-link="([^"]+)"/.exec(bodyOf(await chapterOf(book)))?.[1] ?? "";
  if (book.findLink === undefined) throw new Error("The book finds no links.");
  return valueOf(await book.findLink(name), "the goal of the link");
}

/** A new book of two files, with styles, a drawing and a link from one to the other. */
export const NEW_BOOK: MobiParts = {
  title: "The new sea",
  files: [
    {
      skeleton:
        '<html><head><link rel="stylesheet" href="kindle:flow:0001?mime=text/css"/></head><body aid="A"></body></html>',
      parts: [
        {
          at: 95,
          html: '<h1 aid="B">One</h1><p>See <a href="kindle:pos:fid:0002:off:000000000B">two</a>.</p>',
        },
        { at: 179, html: '<img src="kindle:embed:0001?mime=image/png"/>' },
      ],
    },
    {
      skeleton: "<html><body></body></html>",
      parts: [{ at: 12, html: '<p>Two</p>\n<p aid="C">And the sea.</p>' }],
    },
  ],
  flows: ["p { color: red; background: url(kindle:embed:0001) }"],
  contents: [
    { title: "One", position: [0, 0] },
    { title: "Below", depth: 1, above: 0, position: [2, 11] },
  ],
  pictures: [PNG],
  cover: 0,
};
