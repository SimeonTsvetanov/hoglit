// That a book costs no more than its length, whatever shape it has.
import { describe, expect, it, vi } from "vitest";
import { chapterOf, outlineOf } from "@app/engines/books/kit";
import { openChapters } from "./test/open-made.ts";

// Every shape is a file of half a megabyte to four. That takes a second or two, and more on a busy computer; work that grows
// with the square of the length needs minutes. So the time limit is what these tests check.
vi.setConfig({ testTimeout: 30_000 });

const LONG = 100_000;
const DEEP = "<div>".repeat(99);
const NAV = '<item id="n" href="n.xhtml" media-type="application/xhtml+xml" properties="nav"/>';

describe("what a book costs", () => {
  it.each([
    ["a chapter of boxes in boxes", DEEP + "sea ".repeat(LONG * 10)],
    ["a chapter of tables in tables", "<table><tr><td>".repeat(LONG)],
    ["a chapter of broken tables", "<table>x".repeat(LONG)],
    ["a chapter of links", '<a href="a.xhtml#b">x</a>'.repeat(LONG)],
    ["a chapter of links that nobody closes", '<a href="#b">'.repeat(LONG)],
    ["a chapter of ids without a text", '<b id="b"/>'.repeat(LONG)],
    ["a chapter of styles", '<b style="a:b">x</b>'.repeat(LONG)],
    ["a chapter of gaps", " ".repeat(LONG * 10)],
    ["an element with a mass of attributes", `<p ${'a="b" '.repeat(LONG)}>x</p>`],
  ])("stays in proportion to the length of %s", async (_, chapter) => {
    const book = await openChapters({ "a.xhtml": chapter });
    await chapterOf(book);
    expect((await outlineOf(book)).chapters).toHaveLength(1);
  });

  it.each([
    ["lines in lines", `<nav epub:type="toc">${'<ol><li><a href="a.xhtml">x</a>'.repeat(LONG)}`],
    [
      "lines beside lines, with as many pages",
      ["toc", "page-list"]
        .map(
          (type) =>
            `<nav epub:type="${type}"><ol>${'<li><a href="a.xhtml">x</a></li>'.repeat(LONG / 2)}</ol></nav>`,
        )
        .join(""),
    ],
    ["lines that lead nowhere", `<nav epub:type="toc"><ol>${"<li>x</li>".repeat(LONG)}</ol></nav>`],
  ])("stays in proportion to the length of contents with %s", async (_, nav) => {
    const files = { "OEBPS/n.xhtml": nav };
    const book = await openChapters({ "a.xhtml": "<p>One</p>" }, { items: NAV, files });
    expect((await outlineOf(book)).chapters).toHaveLength(1);
  });

  it("gives a chapter also when a font of seven million characters stands in its styles", async () => {
    const font = "x".repeat(7_000_000);
    const page = `<link rel="stylesheet" href="a.css"/><p style="a:url('${font}')">x</p><p style="a:'${font}">x</p>`;
    const files = { "OEBPS/a.css": `@font-face{src:url(data:font/ttf;base64,${font})}p{}` };
    const book = await openChapters({ "a.xhtml": page }, { files });
    const { styles } = await chapterOf(book);
    expect(styles[0]).toBe("@font-face{src:none}p{}");
    expect(styles[1]?.startsWith(".own-style-0:not(#a#b#c) { a:none }\n")).toBe(true);
    expect(styles[1]?.endsWith("x' }")).toBe(true);
    expect((await outlineOf(book)).chapters).toHaveLength(1);
  });

  it("takes no address longer than any of an honest book", async () => {
    const book = await openChapters({ "a.xhtml": `<a href="${"./".repeat(1000)}a.xhtml">x</a>` });
    expect((await chapterOf(book)).html).not.toContain("data-link");
  });
});
