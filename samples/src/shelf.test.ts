// What the samples promise to the tests that ask for them.
import { describe, expect, it } from "vitest";
import {
  MARKED_TEXTS,
  PLAIN_TEXTS,
  SHELF_BOOKS,
  SOUND_BOOKS,
  type MarkedTextName,
  type PlainTextName,
  type SoundBookName,
} from "./names.ts";
import { readBook, readMarkedText, readRecord, readText } from "./shelf.ts";
import { readPage, readZip } from "./test/read-zip.ts";
import { readWords } from "./test/words.ts";

const joinLines = (text: string): string => text.replaceAll(/\s+/g, " ").trim();
const findPackage = (book: Uint8Array): string => {
  const container = readPage(book, "META-INF/container.xml");
  return readPage(book, /full-path="([^"]+)"/.exec(container)?.[1] ?? "");
};

describe("a sound book", () => {
  it.each(SOUND_BOOKS)("begins with what makes it an EPUB: %s", (name) => {
    const [first] = readZip(readBook(name));

    expect(first).toMatchObject({ path: "mimetype", isStored: true });
    expect(new TextDecoder().decode(first?.bytes)).toBe("application/epub+zip");
  });

  it.each(SOUND_BOOKS)("holds every file that it lists: %s", (name) => {
    const book = readBook(name);
    const paths = readZip(book).map(({ path }) => path.split("/").at(-1));
    const listed = [...findPackage(book).matchAll(/<item [^>]*href="([^"]+)"/g)];

    expect(listed.length).toBeGreaterThan(2);
    expect(paths).toEqual(
      expect.arrayContaining(listed.map(([, href]) => href?.split("/").at(-1))),
    );
  });

  it.each(SOUND_BOOKS)("bears the title, author and language of its record: %s", (name) => {
    const text = findPackage(readBook(name));
    const { title, author, language } = readRecord(name);

    expect(/<dc:title[^>]*>([^<]+)</.exec(text)?.[1]).toBe(title);
    expect(/<dc:creator[^>]*>([^<]+)</.exec(text)?.[1]).toBe(author);
    expect(/<dc:language[^>]*>([^<]+)</.exec(text)?.[1]).toBe(language);
  });

  it.each(SHELF_BOOKS)(
    "names Project Gutenberg nowhere, as its terms ask of a changed book: %s",
    (name) => {
      const texts = readZip(readBook(name)).map(({ bytes }) => new TextDecoder().decode(bytes));

      expect(texts.filter((text) => /gutenberg|pglaf/i.test(text))).toEqual([]);
    },
  );
});

describe("the kinds of book", () => {
  const countEntries = (contents: string): number =>
    [...contents.matchAll(/<navPoint |<li/g)].length;

  it("are EPUB 2 and EPUB 3", () => {
    expect(findPackage(readBook("magi"))).toContain('version="2.0"');
    expect(findPackage(readBook("alice"))).toContain('version="3.0"');
  });

  it("have nested contents and the pages of a printed book", () => {
    const contents = readPage(readBook("childs-garden"), "EPUB/contents.xhtml");

    expect(contents).toMatch(/<li>\s*<a [^>]+>[^<]+<\/a>\s*<ol>/);
    expect(contents).toContain('epub:type="page-list"');
  });

  it("have no chapters", () => {
    const book = readBook("magi");
    const path = readZip(book).find((file) => file.path.endsWith(".ncx"))?.path ?? "";
    const chapters = readPage(book, path).replace(/<pageList[\s\S]*/, "");

    expect(countEntries(chapters)).toBe(1);
  });

  it("have one very long chapter", () => {
    const words = readWords(readPage(readBook("walden-economy"), "EPUB/economy.xhtml")).split(" ");

    expect(words.length).toBeGreaterThan(25_000);
  });
});

/** The book of each text, so that a new one does not compile without it. `museum-letter` was written as a text alone. */
const BOOKS: Readonly<Record<PlainTextName | MarkedTextName, SoundBookName | undefined>> = {
  "alice-1": "alice",
  "chestnut-yard-1": "chestnut-yard",
  "chestnut-yard-2": "chestnut-yard",
  "magi-marked": "magi",
  "museum-letter": undefined,
};

describe("a text", () => {
  const texts = [
    ...PLAIN_TEXTS.map((name) => ({ name, text: readText(name) })),
    ...MARKED_TEXTS.map((name) => ({ name, text: readMarkedText(name).text })),
  ];
  const chapters = texts.flatMap(({ name, text }) => {
    const book = BOOKS[name];
    return book === undefined ? [] : [{ name, book, text: joinLines(text) }];
  });

  it.each([...PLAIN_TEXTS])("has paragraphs and no line breaks inside them: %s", (name) => {
    const paragraphs = readText(name).split("\n\n");

    expect(paragraphs.length).toBeGreaterThan(10);
    expect(paragraphs.filter((paragraph) => paragraph.trim() === "")).toEqual([]);
  });

  it.each(chapters)("is a chapter of its book, word for word: $name", ({ text, book }) => {
    const pages = readZip(readBook(book))
      .filter(({ path }) => path.endsWith("html"))
      .map(({ bytes }) => readWords(new TextDecoder().decode(bytes)));

    expect(pages.filter((page) => page.includes(text))).toHaveLength(1);
  });

  it.each(MARKED_TEXTS)("says where each of its sentences ends: %s", (name) => {
    const { text, paragraphs } = readMarkedText(name);
    const sentences = paragraphs.flat();

    expect(sentences.length).toBeGreaterThan(50);
    expect(text).not.toContain("#");
    expect(sentences.filter((sentence) => sentence !== sentence.trim() || sentence === "")).toEqual(
      [],
    );
    expect(text).toBe(paragraphs.map((paragraph) => paragraph.join(" ")).join("\n\n"));
  });

  it.each([
    {
      language: "bg",
      hard: {
        abbreviation: /проф\. /,
        quotation: /„/,
        dash: /^— /m,
        ellipsis: /…/,
        number: /\d,\d/,
      },
    },
    // English speech stands in quotation marks, so it has no dash in front.
    {
      language: "en",
      hard: { abbreviation: /Mr\. /, quotation: /“/, ellipsis: /…/, number: /\d\.\d/ },
    },
  ])("holds all that makes a sentence end hard to find: $language", ({ language, hard }) => {
    const text = MARKED_TEXTS.filter((name) => readRecord(name).language === language)
      .map((name) => readMarkedText(name).text)
      .join("\n");

    expect(Object.entries(hard).filter(([, sign]) => !sign.test(text))).toEqual([]);
  });
});
