import { describe, expect, it } from "vitest";
import { bodyOf, chapterOf } from "@app/engines/books/kit";
import type { MobiLine } from "@app/samples";
import { contentsOf, followLink, openParts, PNG } from "./test/open-mobi.ts";

/** Returns the bodies of all chapters of a text. */
async function chaptersOf(text: string): Promise<readonly string[]> {
  const book = await openParts({ text, pictures: [PNG] });
  const numbers = Array.from({ length: book.chapterCount }, (_, number) => number);
  return Promise.all(numbers.map(async (number) => bodyOf(await chapterOf(book, number))));
}

/** Returns a text in which `{name}` stands for the byte where `<name>` begins, in ten digits as every program writes it. */
function pointTo(text: string, mark: string): string {
  const written = text.replaceAll("@@@@@@@@@@", "0000000000");
  const place = new TextEncoder().encode(written.slice(0, written.indexOf(mark))).length;
  return text.replaceAll("@@@@@@@@@@", String(place).padStart(10, "0"));
}

describe("the chapters", () => {
  it("begin where a page has to end, without the mark for it", async () => {
    expect(await chaptersOf("<p>1</p><mbp:pagebreak/><p>2</p><mbp:pagebreak><p>3</p>")).toEqual([
      "<p>1</p>",
      "<p>2</p>",
      "<p>3</p>",
    ]);
  });

  it("have something in them: an empty page goes along with the next one", async () => {
    const text =
      "<head><guide/></head><body><mbp:pagebreak/><p>&nbsp;</p><mbp:pagebreak/><p>1</p>" +
      '<mbp:pagebreak/><img recindex="1"><mbp:pagebreak/> </body>';
    expect(await chaptersOf(text)).toEqual(["<p>\u00a0</p><p>1</p>", '<img data-picture="p0">']);
  });

  it("begin at the headings too, when a part is very long", async () => {
    const long = `<p>${"sea ".repeat(30_000)}</p>`;
    expect(await chaptersOf(`<h2>1</h2>${long}<h2>2</h2>${long}`)).toHaveLength(2);
    expect(await chaptersOf("<h2>1</h2><p>a</p><h2>2</h2><p>b</p>")).toHaveLength(1);
  });
});

describe("a paragraph", () => {
  it.each([
    ['<p width="1em" height="3pt">x</p>', "margin-top: 3pt; text-indent: 1em"],
    ['<p width="-14pt">x</p>', "text-indent: -14pt; padding-left: 14pt"],
    ['<blockquote width="5" height="-2em">x</blockquote>', "text-indent: 5px"],
  ])("says in its size how it is set in: %s", async (text, style) => {
    const chapter = await chapterOf(await openParts({ text }));
    expect(chapter.styles.at(-1)).toContain(`{ ${style} }`);
  });

  it("has no style for a size that is none", async () => {
    const chapter = await chapterOf(await openParts({ text: '<p width="url(a)">x</p>' }));
    expect(chapter.styles).toHaveLength(1);
  });
});

describe("a size of the letters", () => {
  it.each([
    ["7", "1.5"],
    ["+1", "1.13"],
    ["-9", "0.75"],
  ])("%s is %s of the usual one", async (size, times) => {
    const book = await openParts({ text: `<p><font size="${size}">x</font></p>` });
    expect((await chapterOf(book)).styles.at(-1)).toContain(`{ font-size: ${times}em }`);
  });

  it("that is none changes nothing", async () => {
    const book = await openParts({ text: '<p><font size="big">x</font></p>' });
    expect((await chapterOf(book)).styles).toHaveLength(1);
  });
});

describe("a link", () => {
  it.each([
    ["an element", "<p>1</p><a filepos=@@@@@@@@@@>go</a><mbp:pagebreak/><p>море</p><p>the sea</p>"],
    ["a text", "<p>1</p><a filepos='@@@@@@@@@@'>go</a><mbp:pagebreak/><p>море</p>the sea"],
    [
      "the middle of a tag",
      '<a filepos="@@@@@@@@@@">go</a><mbp:pagebreak/><p>море</p><p the sea>x',
    ],
  ])("leads to the byte that it names: %s", async (_, text) => {
    const mark = text.includes("<p>the sea") ? "<p>the sea" : "the sea";
    const book = await openParts({ text: pointTo(text, mark) });
    expect(await followLink(book)).toEqual({
      chapter: 1,
      charactersBefore: 4,
    });
  });

  it("is none when it leads behind the end, or out of the book", async () => {
    const text = '<a filepos=0000099999>a</a><a href="https://example.org">b</a>';
    expect(await chaptersOf(text)).toEqual(["<a>a</a><a>b</a>"]);
  });
});

describe("the contents", () => {
  const TEXT = "<h1>Море</h1><p>a</p><h2>Two</h2><p>b</p><mbp:pagebreak/><h1>Three</h1><p>c</p>";

  it("come from the list of the book, a line under the line that it names", async () => {
    const contents: readonly MobiLine[] = [
      { title: "One", place: 0 },
      { title: "Three", place: TEXT.length + 4 - 24 },
      { title: "Two", depth: 1, above: 0, place: 25 },
    ];
    expect(await contentsOf(await openParts({ text: TEXT, contents }))).toEqual([
      ["One", 0, 0, 0],
      ["Two", 1, 0, 5],
      ["Three", 0, 1, 0],
    ]);
  });

  it("come from the page that the head names, when there is no list", async () => {
    const text = pointTo(
      '<head><guide><reference type="toc" filepos=@@@@@@@@@@ /></guide></head><p>1</p><mbp:pagebreak/>' +
        "<ul><li><a filepos=0000000080>One</a><ul><li><a filepos=0000000085>Below</a></ul></ul>",
      "<ul>",
    );
    const contents = await contentsOf(await openParts({ text }));
    expect(contents.map(([title, depth]) => [title, depth])).toEqual([
      ["One", 0],
      ["Below", 1],
    ]);
  });

  it("are the headings, when nothing else says them", async () => {
    expect(await contentsOf(await openParts({ text: TEXT }))).toEqual([
      ["Море", 0, 0, 0],
      ["Two", 1, 0, 5],
      ["Three", 0, 1, 0],
    ]);
  });
});
