import { describe, expect, it } from "vitest";
import { describeEpub, type EpubDescription } from "./describe-epub.ts";
import { readMarkup } from "./markup/read-markup.ts";

const describeFrom = (metadata: string): EpubDescription => describeEpub(readMarkup(metadata));

describe("the title of an EPUB", () => {
  it("is the first one that is not empty", () => {
    expect(describeFrom("<dc:title> </dc:title><dc:title>The sea</dc:title>").title).toBe(
      "The sea",
    );
  });

  it("is the one that EPUB 3 calls the main one, wherever it stands", () => {
    const { title } = describeFrom(`
      <dc:title id="t1">A story</dc:title><dc:title id="t2">The sea</dc:title>
      <meta refines="#t1" property="title-type">subtitle</meta>
      <meta refines="#t2" property="title-type"> main\n</meta>`);
    expect(title).toBe("The sea");
  });

  it("is empty when the book has none", () => {
    expect(describeFrom("").title).toBe("");
  });
});

describe("the authors of an EPUB", () => {
  it("are those whose role is to write, in EPUB 2 and in EPUB 3", () => {
    const { authors } = describeFrom(`
      <dc:creator opf:role="ill">I. Painter</dc:creator><dc:creator opf:role="aut">A. One</dc:creator>
      <dc:creator id="c3">B. Two</dc:creator><dc:creator id="c4">T. Translator</dc:creator>
      <meta refines="#c3" property="role">aut</meta><meta refines="#c4" property="role">trl</meta>`);
    expect(authors).toEqual(["A. One", "B. Two"]);
  });

  it.each([
    ["in the order aut, ill", ["aut", "ill"]],
    ["in the order ill, aut", ["ill", "aut"]],
    ["with spaces and capital letters", [" Aut "]],
    ["and in EPUB 2 only as a painter", ["aut"], "ill"],
    ["and in EPUB 2 none", [], ""],
    ["and in EPUB 2 only in capital letters", [], "AUT "],
  ])("have written it whatever else they did: %s", (_, roles, oldRole = "ill") => {
    const said = roles.map((role) => `<meta refines="#a" property="role">${role}</meta>`).join("");
    const { authors } = describeFrom(
      `<dc:creator id="a" opf:role="${oldRole}">A. Both</dc:creator>
       <dc:creator opf:role="aut">B. Two</dc:creator>${said}`,
    );
    expect(authors).toEqual(["A. Both", "B. Two"]);
  });

  it("are also those of whom nothing is said, beside one with a role", () => {
    const { authors } = describeFrom(
      '<dc:creator>A. One</dc:creator><dc:creator opf:role="aut">B. Two</dc:creator>',
    );
    expect(authors).toEqual(["A. One", "B. Two"]);
  });

  it("give each text once when their lines stand inside each other", () => {
    const { authors } = describeFrom(
      "<dc:creator>A. <i>One</i><dc:creator>B. Two</dc:creator></dc:creator>",
    );
    expect(authors).toEqual(["A. One", "B. Two"]);
    const { length } = describeFrom(`${"<dc:creator>".repeat(95)}${"x".repeat(1000)}`).authors;
    expect(length).toBe(1);
  });

  it("are all who are named when nobody is said to write", () => {
    expect(describeFrom('<dc:creator opf:role="edt">E. Editor</dc:creator>').authors).toEqual([
      "E. Editor",
    ]);
  });
});

describe("the language of an EPUB", () => {
  it("is the first one, and none when the book does not say it", () => {
    const { language } = describeFrom(
      "<dc:language/><dc:language>\n bg </dc:language><dc:language>en</dc:language>",
    );
    expect(language).toBe("bg");
    expect(describeFrom("").language).toBeUndefined();
  });
});

describe("the series of an EPUB", () => {
  it("is read as calibre writes it", () => {
    const { series } = describeFrom(
      '<meta name="calibre:series_index" content="2.5"/><meta name="calibre:series" content="Seas &amp; shores"/>',
    );
    expect(series).toEqual({ name: "Seas & shores", number: 2.5 });
  });

  it("is read as EPUB 3 writes it, before calibre, and never from a set that is no series", () => {
    const { series } = describeFrom(`
      <meta name="calibre:series" content="Old"/>
      <meta property="belongs-to-collection" id="s1">All works</meta>
      <meta refines="#s1" property="collection-type">set</meta>
      <meta property="belongs-to-collection" id="s2">The seas</meta>
      <meta refines="#s2" property="collection-type"> series </meta>
      <meta refines="#s2" property="group-position"> 3 </meta>`);
    expect(series).toEqual({ name: "The seas", number: 3 });
  });

  it.each(["", "two", "2.2.1", "-1", "Infinity", "0x10"])(
    'has no number when it is "%s"',
    (position) => {
      const { series } = describeFrom(
        `<meta name="calibre:series" content="Seas"/><meta name="calibre:series_index" content="${position}"/>`,
      );
      expect(series).toEqual({ name: "Seas", number: undefined });
    },
  );

  it("is none when the book names none, or an empty one", () => {
    expect(describeFrom("").series).toBeUndefined();
    expect(describeFrom('<meta name="calibre:series" content=" "/>').series).toBeUndefined();
  });
});
