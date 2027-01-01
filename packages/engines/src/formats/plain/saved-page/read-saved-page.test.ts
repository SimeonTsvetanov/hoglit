import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { type Bytes, charactersOf } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { bodyOf, chapterOf, fileOf, outlineOf } from "@app/engines/books/kit";
import { makeMhtml, makePage } from "@app/samples";
import { knowsPlain } from "../knows-plain.ts";
import { plainOpener } from "../opener.ts";
import { contentsOf, encode, openPlain } from "../test/open-plain.ts";
import { isSavedPage } from "./read-saved-page.ts";

const PICTURE = makePage({ width: 4, height: 4, colours: [[200, 60, 60]] });
const HTML = `<!DOCTYPE html><html lang="bg"><head><title>Морето</title><meta name="author" content="Мира Хил">
<link rel="stylesheet" href="a/s.css"></head><body><h1>Морето</h1><h2>Първа глава</h2><p class="red">Имало = едно море.</p>
<img src="a/p.png?x=1&amp;y=2"><img src="/book/a/p.png?x=1&amp;y=2"><img src="http://other.example/a.png"><h2>Втора глава</h2><p>Край.</p></body></html>`;
const BOOK = makeMhtml({
  html: HTML,
  files: {
    "http://sea.example/book/a/p.png?x=1&y=2": { type: "image/png", bytes: PICTURE },
    "http://sea.example/book/a/s.css": { type: "text/css", bytes: encode(".red{color:red}") },
  },
});

/** A file by hand: its first lines, and then what stands below them. */
const file = (head: string, body: string): Bytes => encode(`MIME-Version: 1.0\n${head}\n\n${body}`);

describe("a saved web page", () => {
  it("is known, opened, and says what its page says", async () => {
    expect(knowsPlain(BOOK)).toBe(true);
    const book = await openPlain(BOOK);
    expect(book).toMatchObject({
      format: "mhtml",
      title: "Морето",
      authors: ["Мира Хил"],
      language: "bg",
    });
    const { contents } = await outlineOf(book);
    expect(contents.map(({ title }) => title)).toEqual(["Първа глава", "Втора глава"]);
  });

  it("shows the pictures that lie in the file, each once, and none from the web", async () => {
    const book = await openPlain(BOOK);
    const body = bodyOf(await chapterOf(book));
    expect(body).toContain("Имало = едно море.");
    expect(body.match(/<img[^>]*>/g)).toEqual([
      '<img data-picture="s0">',
      '<img data-picture="s0">',
      "<img>",
    ]);
    const picture = valueOf(await book.loadPicture("s0"), "the picture");
    expect(picture).toEqual({ bytes: PICTURE, mediaType: "image/png" });
  });

  it("wears the style sheets that lie in the file", async () => {
    const { styles } = valueOf(await (await openPlain(BOOK)).loadChapter(0), "the chapter");
    expect(styles.join("")).toContain("color:red");
  });

  it("finds a picture by the name that the page gives it", async () => {
    const bytes = btoa(charactersOf(PICTURE));
    const book = await openPlain(
      file(
        'Content-Type: multipart/related; boundary="b"',
        `--b\nContent-Type: text/html\n\n<html><body>Sea<img src="cid:one@sea"></body></html>\n--b\nContent-Type: image/png\nContent-ID: <one@sea>\nContent-Transfer-Encoding: base64\n\n${bytes}\n--b--\n`,
      ),
    );
    expect(bodyOf(await chapterOf(book))).toContain('data-picture="s0"');
  });

  it("finds the page in parts that lie in other parts, and in its own encoding", async () => {
    const page = `<html><head><title>=CC=EE=F0=E5</title></head><body>=CC=EE=F0=E5</body></html>`;
    const inner = `Content-Type: multipart/alternative; boundary=in\n\n--in\nContent-Type: text/plain\n\nSea\n--in\nContent-Type: text/html; charset="windows-1251"\nContent-Transfer-Encoding: Quoted-Printable\n\n${page}\n--in--`;
    const book = await openPlain(
      file('Content-Type: multipart/related;\n boundary="out"', `--out\n${inner}\n--out--`),
    );
    expect(book.title).toBe("Море");
  });

  it("opens a page that is the whole file", async () => {
    const book = await openPlain(file("Content-Type: text/html", "<html><body>Sea</body></html>"));
    expect(bodyOf(await chapterOf(book))).toBe("Sea");
  });

  it("says that a file without a page is damaged", async () => {
    const read = await plainOpener.open(
      fileOf(file("Content-Type: multipart/related; boundary=b", "--b\n\nnothing\n--b--")),
    );
    expect(read).toMatchObject({ error: { code: "READER_FILE_DAMAGED" } });
  });

  it("never throws, wherever the file is cut or changed", async () => {
    await fc.assert(
      fc.property(fc.nat(BOOK.length - 1), fc.nat(255), fc.boolean(), async (at, byte, cut) => {
        const changed = cut ? BOOK.slice(0, at) : BOOK.slice();
        if (!cut) changed[at] = byte;
        const read = await plainOpener.open(fileOf(changed));
        if (read.ok) await read.value.loadChapter(0);
      }),
      { numRuns: 150 },
    );
  });
});

it.each([
  ["a letter that begins like one", "Dear Mira,\nContent: the sea\n", false],
  [
    "a text that tells of the lines",
    "The sea\nMIME-Version: 1.0\nContent-Type: text/html\n",
    false,
  ],
  [
    "a saved page with its lines in another order",
    "Content-Type: multipart/related;\n\tboundary=b\nX: y\nMIME-Version: 1.0\n\n",
    true,
  ],
])("%s: %#", (_, text, expected) => {
  expect(isSavedPage(text)).toBe(expected);
});

it("leaves a page without such lines to the reader of pages", async () => {
  expect(await contentsOf("<html><body><h2>One</h2>a<h2>Two</h2>b</body></html>")).toHaveLength(2);
});
