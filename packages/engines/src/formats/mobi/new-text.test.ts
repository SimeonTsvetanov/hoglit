import { describe, expect, it } from "vitest";
import { bodyOf, chapterOf } from "@app/engines/books/kit";
import { contentsOf, followLink, NEW_BOOK, openParts, PNG } from "./test/open-mobi.ts";

const page = (html: string) => ({
  skeleton: "<html><body></body></html>",
  parts: [{ at: 12, html }],
});

it("puts the parts of a file into its skeleton", async () => {
  const chapter = await chapterOf(await openParts(NEW_BOOK));
  expect(bodyOf(chapter)).toMatch(
    /^<h1 id="aid-B">One<\/h1><p>See <a data-link="[^"]+">two<\/a>\.<\/p><img data-picture="p0">$/,
  );
});

it("gives a chapter its style sheets, without an address in them", async () => {
  const { styles } = await chapterOf(await openParts(NEW_BOOK));
  expect(styles).toEqual(["p { color: red; background: none }"]);
});

it("leads a link to the element at its byte", async () => {
  const book = await openParts(NEW_BOOK);
  expect(await followLink(book)).toEqual({
    chapter: 1,
    charactersBefore: 4,
  });
});

it("lists the contents, a line under the line that it names", async () => {
  expect(await contentsOf(await openParts(NEW_BOOK))).toEqual([
    ["One", 0, 0, 0],
    ["Below", 1, 1, 4],
  ]);
});

describe("a drawing behind the text", () => {
  const SVG = '<svg viewBox="0 0 1 1"><image xlink:href="kindle:embed:0001?mime=image/png"/></svg>';

  it("stands in the page, with the picture of the book in it", async () => {
    const files = [page('<p><img src="kindle:flow:0001?mime=image/svg+xml"/></p>')];
    const book = await openParts({ files, flows: [SVG], pictures: [PNG] });
    expect(bodyOf(await chapterOf(book))).toBe(
      '<p><svg viewbox="0 0 1 1"><image data-picture="p0"></image></svg></p>',
    );
  });

  it("is an empty picture when it is not there", async () => {
    const files = [page('<img src="kindle:flow:0007?mime=image/svg+xml"/><p>1</p>')];
    expect(bodyOf(await chapterOf(await openParts({ files })))).toBe("<img><p>1</p>");
  });
});
