import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Publication } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { countCharacters } from "@app/core/text";
import { bodyOf, chapterOf, fileOf, outlineOf, textOfBody } from "@app/engines/books/kit";
import { makeFb2 } from "@app/samples";
import { fb2Opener } from "./opener.ts";
import { openParts } from "./test/open-fb2.ts";

const section = (title: string, inside: string): string =>
  `<section><title><p>${title}</p></title>${inside}</section>`;
const text = (length: number): string => `<p>${"sea ".repeat(length / 4)}</p>`;

/** Returns the first word of each chapter. */
async function chaptersOf(book: Publication): Promise<readonly string[]> {
  const words: string[] = [];
  for (let chapter = 0; chapter < book.chapterCount; chapter += 1) {
    const body = bodyOf(await chapterOf(book, chapter));
    words.push(
      body
        .replaceAll(/<[^>]*>/g, " ")
        .trim()
        .split(/\s/)[0] ?? "",
    );
  }
  return words;
}

describe("a book is cut", () => {
  it("at its outer sections, and at those in a long one", async () => {
    const long = section("Part", section("One", text(60_000)) + section("Two", text(60_000)));
    const short = section("Three", section("Four", text(1000)) + section("Five", text(1000)));
    const book = await openParts({ bodies: `<body>${long}${short}</body>` });
    expect(await chaptersOf(book)).toEqual(["Part", "One", "Two", "Three"]);
    const { contents } = await outlineOf(book);
    expect(contents.map(({ title, depth, chapter }) => [title, depth, chapter])).toEqual([
      ["Part", 0, 0],
      ["One", 1, 1],
      ["Two", 1, 2],
      ["Three", 0, 3],
      ["Four", 1, 3],
      ["Five", 1, 3],
    ]);
  });

  it("without a page for what is empty, and without losing what stands between two sections", async () => {
    const bodies = `<body> <section> <section><p>One</p></section>${text(120_000)}<section><p>Two</p></section></section></body>`;
    const book = await openParts({ bodies });
    expect(await chaptersOf(book)).toEqual(["One", "Two"]);
    expect((await outlineOf(book)).chapters[0]?.characters).toBe(120_002);
  });

  it("not at all when it has no section", async () => {
    const book = await openParts({ bodies: "<body><p>One</p><p>Two</p></body>" });
    expect(await chaptersOf(book)).toEqual(["One"]);
  });

  it("with one chapter for all notes, which has a line in the contents when it has a name", async () => {
    const notes = `<body name="notes"><title><p>Notes</p></title>${section("1", "<p>a</p>").repeat(3)}</body>`;
    const book = await openParts({ bodies: `<body>${section("One", "<p>a</p>")}</body>${notes}` });
    expect(book.chapterCount).toBe(2);
    const { contents } = await outlineOf(book);
    expect(contents.map(({ title, chapter }) => [title, chapter])).toEqual([
      ["One", 0],
      ["Notes", 1],
    ]);
  });
});

describe("a tag", () => {
  it.each([
    ["in a comment", "<!-- </section><section> -->"],
    ["in a text that is no markup", "<![CDATA[</section><section>]]>"],
    ["that is closed at once", "<section/>"],
  ])("%s divides nothing", async (_, written) => {
    const book = await openParts({
      bodies: `<body><section><p>One${written}</p></section><section><p>Two</p></section></body>`,
    });
    expect(book.chapterCount).toBe(2);
  });

  it("can have a prefix", async () => {
    const bodies = "<f:body><f:section><f:title><f:p>One</f:p></f:title></f:section></f:body>";
    const { contents } = await outlineOf(await openParts({ bodies }));
    expect(contents.map(({ title }) => title)).toEqual(["One"]);
  });

  it("is looked for in a moment, however many begin and never end", async () => {
    const start = performance.now();
    await openParts({
      bodies: `<body><section><p>One</p>${"<section ".repeat(200_000)}</section></body>`,
    });
    expect(performance.now() - start).toBeLessThan(5000);
  });
});

it("leads a link to a word in another chapter", async () => {
  const bodies = `<body><section><p>See <a l:href="#b">there</a>.</p></section><section><p>One <strong id="b">two</strong></p></section></body>`;
  const book = await openParts({ bodies });
  const name = /data-link="([^"]+)"/.exec((await chapterOf(book)).html)?.[1] ?? "";
  if (book.findLink === undefined) throw new Error("The book finds no links.");
  const point = valueOf(await book.findLink(name), "the link");
  expect(point).toEqual({ chapter: 1, charactersBefore: 4 });
});

it("counts the text that it writes, and never throws, whatever a file holds", async () => {
  const names =
    "body section title p poem stanza v image a cite epigraph table tr td binary emphasis";
  const pieces = [
    ...names
      .split(" ")
      .flatMap((name) => [`<${name}>`, `</${name}>`, `<${name} id="a" l:href="#a"/>`]),
    ...[
      "море",
      "sea ",
      "\n",
      "&amp;",
      "<",
      "<!--",
      "-->",
      "<![CDATA[",
      "]]>",
      '<body name="notes">',
    ],
  ];
  const bodies = fc.array(fc.constantFrom(...pieces), { maxLength: 40 });
  // Replay a failure with fc.assert(property, { seed, path, endOnFailure: true }) from its message.
  await fc.assert(
    fc.property(bodies, async (some) => {
      const file = makeFb2({ bodies: `<body>${some.join("")}</body>` });
      const opened = await fb2Opener.open(fileOf(new TextEncoder().encode(file)));
      if (!opened.ok) return;
      const { chapters } = await outlineOf(opened.value);
      for (const [chapter, { characters }] of chapters.entries()) {
        const written = textOfBody(bodyOf(await chapterOf(opened.value, chapter)));
        expect(countCharacters(written)).toBe(characters);
      }
    }),
    { numRuns: 300 },
  );
});
