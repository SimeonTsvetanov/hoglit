import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Bytes, Publication } from "@app/core/contracts";
import { OPENER_KIT, type OpenerBench, valueOf } from "@app/core/contracts/kit";
import {
  bodyOf,
  chapterOf,
  fileOf,
  makeNoise,
  outlineOf,
  textOfBody,
  watchFile,
} from "@app/engines/books/kit";
import { type ChmParts, makeChm, makeDoc, makeMp3, readBook, readText } from "@app/samples";
import { engineChm } from "./module.ts";
import { chmOpener } from "./opener.ts";

const { opens } = engineChm;
if (opens === undefined) throw new Error("The manifest names no opener.");

const encode = (text: string): Bytes => new TextEncoder().encode(text);
const page = (body: string): string => `<html><body>${body}</body></html>`;
const line = (name: string, local?: string): string =>
  `<li><object type="text/sitemap"><param name="Name" value="${name}">${
    local === undefined ? "" : `<param name="Local" value="${local}">`
  }</object>`;
const openMade = async (parts: ChmParts): Promise<Publication> =>
  valueOf(await chmOpener.open(fileOf(makeChm(parts))), "the book");

const GIF = Uint8Array.from(
  atob("R0lGODlhAQABAIAAAP8AAP///yH5BAAAAAAALAAAAAABAAEAAAICRAEAOw=="),
  (one) => one.charCodeAt(0),
);
const BOOK: ChmParts = {
  first: "start.htm",
  contents: "toc.hhc",
  files: {
    "toc.hhc": `<ul>${line("Part")}<ul>${line("One", "pages\\one.htm")}${line("Two", "pages/Two.htm#b")}</ul></ul>`,
    "pages/one.htm": page(
      '<p>Once there was a sea.</p><p><a href="mk:@MSITStore:C:\\old\\sea.chm::\\pages\\two.htm#b">On</a> <a href="/notes.htm">Note</a></p><img src="..\\img\\a.gif">',
    ),
    "pages/two.htm": page('<p>And a boat.</p><p id="b">It was far.</p>'),
    "notes.htm": page("<p>Of water.</p>"),
    "start.htm": page("<p>Hello.</p>"),
    "img/a.gif": GIF,
  },
};

/** Most of it is a picture that stands as it is. */
const LARGE = fileOf(
  makeChm({ ...BOOK, isStored: true, files: { ...BOOK.files, "img/b.gif": makeNoise(3_000_000) } }),
);

const bench = (sound: Bytes): OpenerBench => ({
  opens,
  sound: fileOf(sound),
  large: LARGE,
  damaged: fileOf(sound.slice(0, 700)),
  foreign: [
    fileOf(readBook("alice")),
    fileOf(makeMp3({ seconds: 1 })),
    fileOf(makeDoc()),
    fileOf(encode(readText("alice-1"))),
    fileOf(encode("ITSF is what a CHM begins with.")),
  ],
});

describe.each([
  ["a packed book", makeChm(BOOK)],
  ["a book that is not packed", makeChm({ ...BOOK, isStored: true })],
  ["a book of the second version", makeChm({ ...BOOK, version: 2 })],
])("%s", (_, file) => {
  it.each(OPENER_KIT)("$promise", ({ run }) => run(bench(file)));
});

describe("the pages", () => {
  it("begin with the first one, follow the contents, and end with those that no line names", async () => {
    const book = await openMade(BOOK);
    const texts = [];
    for (let chapter = 0; chapter < book.chapterCount; chapter += 1) {
      texts.push(textOfBody(bodyOf(await chapterOf(book, chapter))));
    }
    expect(texts.map((text) => text.slice(0, 8))).toEqual([
      "Hello.",
      "Once the",
      "And a bo",
      "Of water",
    ]);
  });

  it("give the contents their lines, each where it leads", async () => {
    const { contents } = await outlineOf(await openMade(BOOK));
    expect(contents).toMatchObject([
      { title: "Part", depth: 0, chapter: 1, charactersBefore: 0 },
      { title: "One", depth: 1, chapter: 1, charactersBefore: 0 },
      { title: "Two", depth: 1, chapter: 2, charactersBefore: 11 },
    ]);
  });

  it("find pictures and other pages by the addresses of Windows", async () => {
    const book = await openMade(BOOK);
    const body = bodyOf(await chapterOf(book, 1));
    const names = [...body.matchAll(/data-link="([^"]+)"/g)].map(([, name = ""]) => name);
    const links = await Promise.all(names.map(async (name) => book.findLink?.(name)));
    expect(links.map((link) => link && valueOf(link, "the link"))).toEqual([
      { chapter: 2, charactersBefore: 11 },
      { chapter: 3, charactersBefore: 0 },
    ]);
    const picture = /<img[^>]+"(p\d+)"/.exec(body)?.[1] ?? "";
    expect(valueOf(await book.loadPicture(picture), "the picture")).toEqual({
      bytes: GIF,
      mediaType: "image/gif",
    });
  });

  it("come out of a long book one by one: what is packed before them stays packed", async () => {
    const words = page(`<p>${readText("alice-1")}</p>`);
    const files = Object.fromEntries(
      Array.from({ length: 30 }, (_, number) => [`${String(number)}.htm`, words] as const),
    );
    const file = watchFile(fileOf(makeChm({ files: { ...files, "last.htm": page("The end.") } })));
    const book = valueOf(await chmOpener.open(file), "the book");
    file.parts.length = 0;
    expect(textOfBody(bodyOf(await chapterOf(book, 30)))).toBe("The end.");
    const read = file.parts.reduce((sum, { length }) => sum + length, 0);
    expect(read).toBeLessThan(file.size / 3);
  });
});

it("gives each page the letters and the paper of the reader, after the styles of the book", async () => {
  const files = {
    "a.htm":
      '<html><head><link rel="stylesheet" href="a.css"></head><body><p>Sea.</p></body></html>',
    "a.css": "body { font-size: 80% }",
  };
  const { styles } = await chapterOf(await openMade({ files }));
  expect(styles).toEqual(["body { font-size: 80% }", expect.stringContaining("font: inherit")]);
});

describe("what a book says of itself", () => {
  /** In Windows-1251, where the letters stand in the order of the alphabet. */
  const inOldLetters = (text: string): Uint8Array =>
    Uint8Array.from(text, (one) => {
      const code = one.charCodeAt(0);
      return code < 0x80 ? code : code - 0x410 + 0xc0;
    });
  const CYRILLIC = {
    "toc.hhc": inOldLetters(`<ul>${line("Глава първа", "a.htm")}</ul>`),
    "a.htm": inOldLetters(page("<p>Имало едно море.</p>")),
  };

  it("is its title and its language", async () => {
    const book = await openMade({ ...BOOK, title: "The sea", locale: 0x809 });
    expect(book).toMatchObject({ format: "chm", title: "The sea", authors: [], language: "en" });
  });

  it("can be in the old letters of its language", async () => {
    const book = await openMade({ title: inOldLetters("Морето"), locale: 0x402, files: CYRILLIC });
    expect(book).toMatchObject({ title: "Морето", language: "bg" });
    expect(textOfBody(bodyOf(await chapterOf(book)))).toBe("Имало едно море.");
  });

  it("names no language when an English Windows has made a book in Cyrillic", async () => {
    const book = await openMade({ title: inOldLetters("Морето"), files: CYRILLIC });
    expect(book).toMatchObject({ title: "Морето", language: undefined });
    expect((await outlineOf(book)).contents).toMatchObject([{ title: "Глава първа" }]);
  });

  it("can be nothing: the pages are still there, and a list of contents is found by its ending", async () => {
    const book = await openMade({ ...BOOK, title: "", contents: "", first: "" });
    expect(book.chapterCount).toBe(4);
    expect((await outlineOf(book)).contents).toHaveLength(3);
  });
});

describe("a file that is no book", () => {
  it("is refused when it holds no page", async () => {
    const opened = await chmOpener.open(fileOf(makeChm({ files: { "a.gif": GIF } })));
    expect(opened).toMatchObject({ ok: false, error: { code: "READER_FILE_DAMAGED" } });
  });

  it("never throws, whatever stands in it", async () => {
    const sound = makeChm(BOOK);
    await fc.assert(
      fc.property(fc.nat(sound.length - 1), fc.nat(255), async (at, byte) => {
        const file = Uint8Array.from(sound);
        file[at] = byte;
        const opened = await chmOpener.open(fileOf(file));
        if (opened.ok) await opened.value.countOutline();
      }),
      { numRuns: 300 },
    );
  });
});
