import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { BookFile, Publication } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { countCharacters } from "@app/core/text";
import { HOSTILE_HOST, readBook, SOUND_BOOKS } from "@app/samples";
import { type AddressNames, translateChapter } from "./chapter/translate-chapter.ts";
import { writeChapter } from "./chapter/write-chapter.ts";
import { readHtml } from "./markup/read-markup.ts";
import { epubOpener } from "./opener.ts";
import {
  type EpubParts,
  fileOf,
  findListLine,
  makeEpub,
  makeNoise,
  watchFile,
} from "./test/epub-files.ts";
import { bodyOf, chapterOf, openChapters, outlineOf, textOfBody } from "./test/open-made.ts";
import { randomChapter, textForReaders } from "./test/random-chapters.ts";
import { describeOutline, SAVED_OUTLINES } from "./test/saved-outlines.ts";

const openSample = async (name: Parameters<typeof readBook>[0]) =>
  valueOf(await epubOpener.open(fileOf(readBook(name))), name);

describe.each(SOUND_BOOKS)("%s", (name) => {
  it("has the chapters, the contents and the printed pages that were saved for it", async () => {
    expect(describeOutline(await outlineOf(await openSample(name)))).toEqual(SAVED_OUTLINES[name]);
  });

  it("counts the text of each chapter as it gives it", async () => {
    const book = await openSample(name);
    for (const [chapter, { characters }] of (await outlineOf(book)).chapters.entries()) {
      expect(countCharacters(textOfBody(bodyOf(await chapterOf(book, chapter))))).toBe(characters);
    }
  });
});

it("gives the same text for a KEPUB and for the EPUB of the same book", async () => {
  const [kepub, epub] = [
    await openSample("chestnut-yard-kepub"),
    await openSample("chestnut-yard"),
  ];
  for (let chapter = 0; chapter < epub.chapterCount; chapter += 1) {
    const body = bodyOf(await chapterOf(kepub, chapter));
    expect(textOfBody(body)).toBe(textOfBody(bodyOf(await chapterOf(epub, chapter))));
    expect(body).not.toContain("koboSpan");
  }
  expect(await outlineOf(kepub)).toEqual(await outlineOf(epub));
});

describe("the hostile book", () => {
  it("keeps its words, and no script, handler, address or style in an element", async () => {
    const book = await openSample("hostile");
    for (let chapter = 0; chapter < book.chapterCount; chapter += 1) {
      const { html, styles } = await chapterOf(book, chapter);
      const tags = html.match(/<[^>]*>/g)?.join("") ?? "";
      expect(tags).not.toMatch(/<(?:script|iframe|object|embed|form|link|meta|base|audio|video)/i);
      expect(tags).not.toMatch(
        /\s(?:on\w+|src|srcset|srcdoc|href|xlink:href|action|data|ping|style)=/i,
      );
      expect(tags + styles.join("")).not.toContain(HOSTILE_HOST);
      expect(styles.join("")).not.toMatch(/url\(|@import/i);
    }
    expect(bodyOf(await chapterOf(book, 1))).toContain("Not one request may leave.");
  });

  it("does not grow out of the entities that it declares", async () => {
    const { chapters } = await outlineOf(await openSample("hostile"));
    expect(chapters.at(-1)?.characters).toBeLessThan(300);
  });
});

describe("counting", () => {
  it("counts all that a reader can see, and just the text that it writes, whatever a chapter holds", async () => {
    const names: AddressNames = { pictureAt: () => undefined, linkTo: () => undefined };
    // Replay a failure with fc.assert(property, { seed, path, endOnFailure: true }) from its message.
    await fc.assert(
      fc.property(randomChapter, (chapter) => {
        // The way of a chapter without its book, because opening one takes a hundred times as long.
        const written = writeChapter(translateChapter(readHtml(chapter), names), "");
        const text = textOfBody(bodyOf(written));
        expect(text).toBe(textForReaders(chapter));
        expect(written.characters).toBe(countCharacters(text));
      }),
      { numRuns: 1000 },
    );
  });

  it("parts the words of two paragraphs, but not those of one", async () => {
    const book = await openChapters({ "a.xhtml": "<h1>One</h1><p><b>T</b>wo<br/>three</p>" });
    expect((await outlineOf(book)).chapters).toEqual([{ characters: 11, words: 3 }]);
    const beside = await openChapters({ "a.xhtml": "<p>one</p>two" });
    expect((await outlineOf(beside)).chapters).toEqual([{ characters: 6, words: 2 }]);
  });

  it("reads only the chapters, and not a byte of a picture", async () => {
    const picture = makeNoise(1024 * 1024);
    const file = watchFile(
      fileOf(
        makeEpub({
          items: '<item id="sea" href="sea.png" media-type="image/png"/>',
          files: { "OEBPS/one.xhtml": '<p><img src="sea.png"/>One</p>', "OEBPS/sea.png": picture },
        }),
      ),
    );
    const book = valueOf(await epubOpener.open(file), "the book");
    file.parts.length = 0;
    await outlineOf(book);
    const bytesRead = file.parts.reduce((sum, { length }) => sum + length, 0);
    expect(bytesRead).toBeGreaterThan(0);
    expect(bytesRead).toBeLessThan(10_000);
    // The same watch does see a picture that is asked for.
    const [name = ""] = /(?<=data-picture=")\w+/.exec((await chapterOf(book)).html) ?? [];
    await book.loadPicture(name);
    expect(file.parts.reduce((sum, { length }) => sum + length, 0)).toBeGreaterThan(picture.length);
  });
});

describe("a file that cannot be reached for a moment", () => {
  const FILES: EpubParts = {
    items: '<item id="n" href="n.xhtml" properties="nav"/>',
    files: {
      "OEBPS/n.xhtml": '<nav epub:type="toc"><ol><li><a href="one.xhtml">One</a></li></ol></nav>',
      "OEBPS/one.xhtml": '<link rel="stylesheet" href="a.css"/><p>One</p>',
      "OEBPS/a.css": '@import "b.css";a{}',
      "OEBPS/b.css": "b{}",
    },
  };

  it.each([
    ["counts", (book: Publication) => book.countOutline()],
    ["loads a chapter", (book: Publication) => book.loadChapter(0)],
  ])("is told whenever it happens while a book %s: no part is taken for empty", async (_, ask) => {
    const whole = fileOf(makeEpub(FILES));
    /** Asks a book whose file answers no at one read, and returns the answer and how many reads there were. */
    const askWithout = async (lost: number) => {
      let reads = -Infinity;
      const read: BookFile["read"] = async (from, to) => {
        reads += 1;
        const isGone = reads - 1 === lost;
        return isGone ? { ok: false, error: { code: "STORAGE_BLOCKED" } } : whole.read(from, to);
      };
      const book = valueOf(await epubOpener.open({ size: whole.size, read }), "the book");
      reads = 0;
      return { answer: await ask(book), reads };
    };
    const { answer, reads } = await askWithout(-1);
    expect(answer.ok).toBe(true);
    expect(reads).toBeGreaterThan(3); // more than one file of the book
    for (let lost = 0; lost < reads; lost += 1) {
      const { answer: failure } = await askWithout(lost);
      expect(failure).toEqual({ ok: false, error: { code: "STORAGE_BLOCKED" } });
    }
  });
});

describe("a link in a chapter", () => {
  const nameIn = (html: string): string => /data-link="([^"]*)"/.exec(html)?.[1] ?? "";

  it.each([
    ["the first of two with one id", '<b id="x"/>One<b id="x"/>Two', 0],
    ["the first letter, behind the gap before it", '<p>One</p><h2 id="x">\n Two</h2>', 5],
    ["a no-break space, which is a character", '<p>One</p><h2 id="x">&nbsp;Two</h2>', 3],
    ["the old name of an anchor", '<p>One</p><a name="x">Two</a>', 3],
    ["the old name of one that has an id too", '<p>One</p><a name="x" id="y">Two</a>', 3],
    ["the id of one that has an old name too", '<p>One</p><a name="y" id="x">Two</a>', 3],
    ["what follows a hidden element", '<p>One</p><p id="x" hidden="">no</p><p>Two</p>', 3],
  ])("leads to %s", async (_, body, charactersBefore) => {
    const book = await openChapters({ "a.xhtml": `${body}<p><a href="#x">Go</a></p>` });
    const found = await book.findLink?.(nameIn((await chapterOf(book)).html));
    expect(found).toEqual({ ok: true, value: { chapter: 0, charactersBefore } });
  });

  it.each([
    ["to another chapter", 'href="b.xhtml"', { chapter: 1, charactersBefore: 0 }],
    ["to an element there", 'href="b.xhtml#n&#8222;1"', { chapter: 1, charactersBefore: 5 }],
    ["written for the web", 'href="./B.XHTML#n%E2%80%9E1"', { chapter: 1, charactersBefore: 5 }],
    ["to the same chapter", 'href="#end"', { chapter: 0, charactersBefore: 5 }],
    ["to an element that is not there", 'href="b.xhtml#no"', { chapter: 1, charactersBefore: 0 }],
  ])("leads %s", async (_, address, goal) => {
    const book = await openChapters({
      "a.xhtml": `<p><a ${address}>Go on</a><b id="end"/></p>`,
      "b.xhtml": '<p>One</p>\n<a name="n„1"/> <p>two</p>',
    });
    const found = await book.findLink?.(nameIn((await chapterOf(book)).html));
    expect(found).toEqual({ ok: true, value: goal });
  });

  it.each([
    "https://example.com/",
    "mailto:sea@example.com",
    "java\tscript:run()",
    "no.xhtml",
    "style.css",
  ])("is only a text when it leads to %s", async (address) => {
    const book = await openChapters({ "a.xhtml": `<p><a href="${address}">Sea</a></p>` });
    expect(bodyOf(await chapterOf(book))).toBe("<p><a>Sea</a></p>");
  });

  it("rejects a name that the book did not give", async () => {
    const book = await openChapters({ "a.xhtml": "<p>One</p>" });
    await expect(book.findLink?.("a.xhtml")).rejects.toThrow("gave no link the name");
    await expect(book.findLink?.("7")).rejects.toThrow("no 7");
  });
});

describe("a broken book", () => {
  it("is found by paths in other capitals, with an accent of its own or in the form of the web", async () => {
    const list = `<manifest><item id="a" href="Text/A.xhtml"/><item id="b" href="text/\u0439.xhtml"/>
      <item id="c" href="text/c%20d.xhtml"/><item id="p" href="SEA.png" media-type="image/png"/>
      <item id="n" href="Nav.xhtml" properties="nav"/></manifest>
      <spine><itemref idref="a"/><itemref idref="b"/><itemref idref="c"/></spine>`;
    const files = {
      "META-INF/container.xml": '<rootfile full-path="OEBPS/Book.opf"/>',
      "OEBPS/book.opf": list,
      "OEBPS/text/a.xhtml": '<p>One<img src="../Sea.png"/></p>',
      "OEBPS/text/\u0438\u0306.xhtml": "<p>Two</p>",
      "OEBPS/text/c%20d.xhtml": "<p>Three</p>",
      "OEBPS/sea.png": "waves",
      "OEBPS/nav.xhtml":
        '<nav epub:type="toc"><ol><li><a href="Text/\u0439.xhtml">2</a></li></ol></nav>',
    };
    const book = await openChapters({}, { files });
    const { characters, contents } = describeOutline(await outlineOf(book));
    expect(characters).toEqual([3, 3, 5]);
    expect(contents).toEqual(["1:0 2"]);
    expect(bodyOf(await chapterOf(book))).toBe('<p>One<img data-picture="p0"></p>');
  });

  it("has the contents of EPUB 2 when the page of EPUB 3 is damaged", async () => {
    const items = `<item id="n" href="n.xhtml" properties="nav"/><item id="x" href="toc.ncx"/>`;
    const ncx = `<navMap><navPoint><navLabel><text>One</text></navLabel><content src="one.xhtml"/></navPoint></navMap>`;
    const file = makeEpub({ items, files: { "OEBPS/n.xhtml": "<nav/>", "OEBPS/toc.ncx": ncx } });
    findListLine(file, "OEBPS/n.xhtml").setUint32(24, 1, true); // the size: more comes out, so it is damage
    const book = valueOf(await epubOpener.open(fileOf(file)), "the book");
    expect(describeOutline(await outlineOf(book)).contents).toEqual(["0:0 One"]);
  });

  it("is read in the order of its list when it has no reading order", async () => {
    const list = `<manifest><item id="n" href="n.xhtml" media-type="application/xhtml+xml" properties="nav"/>
      <item id="s" href="s.css" media-type="text/css"/>
      <item id="a" href="a.xhtml" media-type="application/xhtml+xml"/>
      <item id="b" href="b.html" media-type="text/html"/></manifest>`;
    const book = await openChapters(
      { "a.xhtml": "<p>One</p>", "b.html": "<p>Two</p>" },
      { files: { "OEBPS/book.opf": list, "OEBPS/n.xhtml": "<nav/>", "OEBPS/s.css": "p{}" } },
    );
    expect(book.chapterCount).toBe(2);
    expect(bodyOf(await chapterOf(book))).toBe("<p>One</p>");
    expect(bodyOf(await chapterOf(book, 1))).toBe("<p>Two</p>");
  });

  it("shows a picture that stands in the reading order, and the words of a drawing", async () => {
    const list = `<manifest><item id="a" href="a.png" media-type="image/png"/>
      <item id="b" href="b.svg" media-type="image/svg+xml"/></manifest>
      <spine><itemref idref="a"/><itemref idref="b"/></spine>`;
    const drawing = '<svg viewBox="0 0 9 9"><title>Hint</title><text>Sea</text></svg>';
    const files = { "OEBPS/book.opf": list, "OEBPS/a.png": "waves", "OEBPS/b.svg": drawing };
    const book = await openChapters({}, { files });
    expect(bodyOf(await chapterOf(book))).toMatch(/^<img data-picture="p\d+">$/);
    expect(bodyOf(await chapterOf(book, 1))).toBe('<svg viewbox="0 0 9 9"><text>Sea</text></svg>');
  });
});
