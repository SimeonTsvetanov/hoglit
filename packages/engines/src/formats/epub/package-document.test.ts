import { describe, expect, it } from "vitest";
import { textOf } from "./markup/markup.ts";
import { readMarkup } from "./markup/read-markup.ts";
import { readPackage } from "./package-document.ts";

describe("readPackage", () => {
  it("takes each line only from the part of the document where it belongs", () => {
    const { metadata, items, spine } = readPackage(
      readMarkup(`<package>
        <item id="out" href="out.xhtml"/><itemref idref="in"/><title>Out</title>
        <metadata><title>In</title></metadata>
        <manifest><item id="in" href="in.xhtml"/><item id="also" href="also.xhtml"/></manifest>
        <spine><itemref idref="also"/></spine>
      </package>`),
      "OEBPS/book.opf",
    );
    expect(textOf(metadata)).toBe("In");
    expect([...items.keys()]).toEqual(["in", "also"]);
    expect(spine.map(({ path }) => path)).toEqual(["OEBPS/also.xhtml"]);
  });

  it("leaves out an item without an address", () => {
    const { items } = readPackage(readMarkup('<manifest><item id="a"/></manifest>'), "book.opf");
    expect(items.size).toBe(0);
  });
});
