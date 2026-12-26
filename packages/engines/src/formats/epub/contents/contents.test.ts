import { describe, expect, it } from "vitest";
import { outlineOf } from "@app/engines/books/kit";
import type { EpubParts } from "../test/epub-files.ts";
import { openChapters } from "../test/open-made.ts";
import { describeOutline } from "../test/saved-outlines.ts";

const CHAPTERS = {
  "a.xhtml": '<h1 id="a1">One</h1><h2 id="a2">Two</h2>',
  "b.xhtml": '<p>Three</p><b id="p9"/><h2 id="b2">Four</h2>',
};
const NAV = '<item id="n" href="n.xhtml" media-type="application/xhtml+xml" properties="nav"/>';
const NCX = '<item id="x" href="toc.ncx" media-type="application/x-dtbncx+xml"/>';

/** Returns the contents of a book with these lists, each as one line (`describeOutline`). */
async function contentsOf(lists: { readonly nav?: string; readonly ncx?: string }) {
  const { nav = "", ncx = "" } = lists;
  const files = { "OEBPS/n.xhtml": nav, "OEBPS/toc.ncx": ncx };
  const book = await openChapters(CHAPTERS, { items: NAV + NCX, files });
  return describeOutline(await outlineOf(book)).contents;
}

const toc = (list: string): string => `<nav epub:type="toc">${list}</nav>`;
const line = (address: string, title: string, under = ""): string =>
  `<li><a href="${address}">${title}</a>${under}</li>`;
const point = (address: string, title: string, under = ""): string =>
  `<navPoint><navLabel><text>${title}</text></navLabel><content src="${address}"/>${under}</navPoint>`;

describe("the contents of EPUB 3", () => {
  it("are nested as the book nests them, and lead to a letter", async () => {
    const nav =
      toc(`<h1>Contents</h1><ol>${line("a.xhtml", "A", `<ol>${line("a.xhtml#a2", "A 2")}</ol>`)}
      ${line("b.xhtml#b2", "B\n  2")}</ol>`);
    expect(await contentsOf({ nav })).toEqual(["0:0 A", "  0:3 A 2", "1:5 B 2"]);
  });

  it("give a part without an address the place of its first chapter, and drop an empty one", async () => {
    const nav =
      toc(`<ol><li><span>Part 1</span><ol>${line("no.xhtml", "Gone")}${line("b.xhtml", "B")}</ol></li>
      <li><span>Part 2</span></li>${line("https://example.com", "Shop")}</ol>`);
    expect(await contentsOf({ nav })).toEqual(["1:0 Part 1", "  1:0 B"]);
  });

  it("are found in a list of several kinds, and in one whose lines nobody closes", async () => {
    const nav = `<nav epub:type="toc landmarks"><ol><li><a href="a.xhtml">A</a><li><a href="b.xhtml">B</a></ol></nav>`;
    expect(await contentsOf({ nav })).toEqual(["0:0 A", "1:0 B"]);
  });

  it("lead to the beginning when the element is not there, and to a file in other capitals", async () => {
    const nav = toc(`<ol>${line("B.XHTML#no", "B")}</ol>`);
    expect(await contentsOf({ nav })).toEqual(["1:0 B"]);
  });

  it("are read in old HTML, and with the mark of the web alone", async () => {
    const nav = '<NAV role=doc-toc><OL><LI><A HREF="a.xhtml">A<br></A></LI></OL></NAV>';
    expect(await contentsOf({ nav })).toEqual(["0:0 A"]);
  });
});

describe("the contents of EPUB 2", () => {
  const ncx = `<ncx><navMap>${point("a.xhtml", "A", point("a.xhtml#a2", "A 2"))}</navMap>
    <pageList><pageTarget><navLabel><text>9</text></navLabel><content src="b.xhtml#p9"/></pageTarget></pageList></ncx>`;

  it("are read when the page of EPUB 3 has none", async () => {
    expect(await contentsOf({ nav: "<nav><ol/></nav>", ncx })).toEqual(["0:0 A", "  0:3 A 2"]);
  });

  it("are read when no line of the page of EPUB 3 leads to a chapter", async () => {
    const nav = toc(`<ol>${line("Text/a.xhtml", "A")}</ol>`);
    expect(await contentsOf({ nav, ncx })).toEqual(["0:0 A", "  0:3 A 2"]);
  });

  it("give way to those of EPUB 3, but not their printed pages", async () => {
    const nav = toc(`<ol>${line("b.xhtml", "B")}${line("b.xhtml#b2", "B 2")}</ol>`);
    expect(await contentsOf({ nav, ncx })).toEqual(["1:0 B", "1:5 B 2 · 9"]);
  });

  it("give their printed pages also when those of EPUB 3 lead to no chapter", async () => {
    const pages = `<nav epub:type="page-list"><ol>${line("Text/a.xhtml", "1")}</ol></nav>`;
    const nav = toc(`<ol>${line("b.xhtml#b2", "B 2")}</ol>`) + pages;
    expect(await contentsOf({ nav, ncx })).toEqual(["1:5 B 2 · 9"]);
  });
});

describe("a printed page", () => {
  /** Returns the contents of a chapter with two headings, in which these marks stand for three pages. */
  async function pagesOf(
    marks: readonly [string, string, string],
    { items = "", files = {} }: Pick<EpubParts, "items" | "files"> = {},
  ): Promise<readonly string[]> {
    const chapter = `${marks[0]}<p>One</p>${marks[1]}<h2 id="h">Two</h2>${marks[2]}<p>three</p>`;
    const pages = ["1", "2", "3"].map((page) => line(`a.xhtml#p${page}`, page)).join("");
    const nav = `${toc(`<ol>${line("a.xhtml", "A")}${line("a.xhtml#h", "H")}</ol>`)}
      <nav epub:type="page-list"><ol>${pages}</ol></nav>`;
    const book = await openChapters(
      { "a.xhtml": chapter },
      { items: NAV + items, files: { "OEBPS/n.xhtml": nav, ...files } },
    );
    return describeOutline(await outlineOf(book)).contents;
  }

  it("gives no number to an entry when its mark is not in the text", async () => {
    expect(await pagesOf(['<b id="p1"/>', "", ""])).toEqual(["0:0 A · 1", "0:3 H · 1"]);
  });

  it("counts also when its mark is hidden, or stands in what is left out", async () => {
    const hidden = [
      '<b id="p1" hidden=""/>',
      '<div hidden=""><a name="p2"/>2</div>',
      '<video id="p3"/>',
    ] as const;
    expect(await pagesOf(hidden)).toEqual(["0:0 A · 1", "0:3 H · 2"]);
  });

  it("counts also when its mark stands in what is shown only without a picture", async () => {
    const files = { "OEBPS/s.png": "waves" };
    const items = '<item id="s" href="s.png" media-type="image/png"/>';
    const object = '<object data="s.png"><b id="p2"/></object>';
    expect(await pagesOf(['<b id="p1"/>', object, ""], { items, files })).toEqual([
      "0:0 A · 1",
      "0:3 H · 2",
    ]);
  });

  it("is the last one that begins at the entry or before it, in any order of the list", async () => {
    const pages = `<nav epub:type="page-list"><ol>${line("b.xhtml#p9", "9")}${line("a.xhtml", "vii")}
      ${line("a.xhtml#a2", "")}</ol></nav>`;
    const nav = toc(
      `<ol>${line("a.xhtml#a2", "A 2")}${line("b.xhtml", "B")}${line("b.xhtml#b2", "B 2")}</ol>`,
    );
    expect(await contentsOf({ nav: nav + pages })).toEqual([
      "0:3 A 2 · vii",
      "1:0 B · vii",
      "1:5 B 2 · 9",
    ]);
  });
});

it("gives no contents when the book has none, or only noise", async () => {
  expect(await contentsOf({})).toEqual([]);
  expect(await contentsOf({ nav: "<ol><li>", ncx: "%PDF" })).toEqual([]);
});
