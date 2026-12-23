// What becomes of the things that files say about themselves.
import { BOOK, describeBook, type SelfDescription } from "@app/core/library";
import { readRecord, SOUND_BOOKS } from "@app/samples";
import * as fc from "fast-check";
import { describe, expect, it, vi } from "vitest";

const FILE_NAME = "alice.epub";
const NAMELESS: SelfDescription = { format: "epub", title: "", authors: [] };

const describeWith = (said: Partial<SelfDescription>, fileName = FILE_NAME) =>
  describeBook({ ...NAMELESS, ...said }, fileName);

describe("the title", () => {
  it.each(SOUND_BOOKS)("of the sample %s stays as it is", (name) => {
    const { title, author } = readRecord(name);
    expect(describeWith({ title, authors: [author] })).toMatchObject({ title, authors: [author] });
  });

  it.each([
    ["spaces and line breaks", "  Alice\n\t in\u00a0 Wonderland ", "Alice in Wonderland"],
    ["control characters", "Ali\u0000ce\u0085", "Ali ce"],
    ["another direction of writing", "\u202eAlice\u2069 \u200f1", "Alice 1"],
    ["hyphens and spaces without a picture", "Won\u00adder\u200bland\ufeff", "Wonderland"],
    ["half a character", "Alice \ud83d!", "Alice !"],
    ["HTML signs left in", "Alice&apos;s &quot;Tea&quot; &amp; Cake", 'Alice\'s "Tea" & Cake'],
    ["signs as numbers", "&#1055;од &#x438;гото", "Под игото"],
    ["signs by the numbers of Windows", "Alice&#146;s &#128;5 &#159;", "Alice’s €5 Ÿ"],
    ["tags left in", '<p class="t">The <i>Red</i> House</p><br/>Two', "The Red House Two"],
    ["a character without a picture between two spaces", "a \u200b b", "a b"],
    ["letters in two parts, as a Mac writes them", "Кра\u0438\u0306", "Кра\u0439"],
  ])("loses %s", (_what, title, expected) => {
    expect(describeWith({ title }).title).toBe(expected);
  });

  it.each([
    ["amp", "&"],
    ["lt", "<"],
    ["gt", ">"],
    ["quot", '"'],
    ["apos", "'"],
    ["ndash", "–"],
    ["mdash", "—"],
    ["hellip", "…"],
    ["lsquo", "‘"],
    ["rsquo", "’"],
    ["bdquo", "„"],
    ["ldquo", "“"],
    ["rdquo", "”"],
    ["laquo", "«"],
    ["raquo", "»"],
  ])("has the sign that HTML writes as &%s;", (name, sign) => {
    expect(describeWith({ title: `a&${name};b` }).title).toBe(`a${sign}b`);
  });

  it.each("a b big cite em font i q s small span strong sub sup u".split(" "))(
    "loses the tag <%s>, which stands inside a word",
    (tag) => {
      expect(describeWith({ title: `Al<${tag} x="1">ic</${tag}>e` }).title).toBe("Alice");
    },
  );

  it.each("br div h1 h2 h3 h4 h5 h6 hr li ol p ul".split(" "))(
    "has a space for the tag <%s>, which begins a line",
    (tag) => {
      expect(describeWith({ title: `The<${tag}>House` }).title).toBe("The House");
    },
  );

  it.each([
    "Tolstoy, Leo: letters",
    "<Untitled>",
    "1 < 2 > 0",
    "AT&T; a history",
    "&unknown; &#9999999;",
    "***",
    "👨‍👩‍👧 ❤️",
    "نامه‌ها",
    "ALL CAPITALS",
  ])("stays %j: nothing is guessed", (title) => {
    expect(describeWith({ title }).title).toBe(title);
  });

  it("ends at a word, with three points, when it is longer than 500 characters", () => {
    const { title } = describeWith({ title: "дълго ".repeat(200) });
    expect(title).toMatch(/^(дълго )+дълго…$/);
    expect(title.length).toBeLessThanOrEqual(500);
  });

  it.each([
    ["at a space in its second half", `${"a".repeat(300)} ${"b".repeat(600)}`, "a".repeat(300)],
    ["inside a word that fills more than half", `A ${"b".repeat(600)}`, `A ${"b".repeat(497)}`],
  ])("ends %s", (_where, title, kept) => {
    expect(describeWith({ title }).title).toBe(`${kept}…`);
  });

  it("is never cut through the middle of a character", () => {
    expect(describeWith({ title: `a${"😀".repeat(400)}` }).title).toBe(`a${"😀".repeat(249)}…`);
  });

  it("is looked for only in the first 10,000 characters", () => {
    expect(describeWith({ title: `${" ".repeat(9_999)}Alice` }).title).toBe("A");
    expect(describeWith({ title: `${" ".repeat(10_000)}Alice` }).title).toBe("alice");
  });

  it("stays whole when HTML makes the text of the file many times longer", () => {
    const title = `${"Приключения ".repeat(40)}край`;
    const asNumbers = title.replace(/./gu, (sign) => `&#${String(sign.codePointAt(0))};`);
    expect(describeWith({ title: asNumbers }).title).toBe(title);
    const style = "font-family: Times; ".repeat(110);
    expect(describeWith({ title: `<span style="${style}">Alice</span>` }).title).toBe("Alice");
  });

  // Putting many accents into their order takes seconds. The length is checked, because a time would differ by machine.
  it("never has more than 2,500 characters put into their order at once", () => {
    const normalize = vi.spyOn(String.prototype, "normalize");
    describeWith({ title: `a${"\u0301\u0323".repeat(100_000)}` });
    const lengths = normalize.mock.contexts.map((text) => String(text).length);
    expect(Math.max(...lengths)).toBe(2_500);
  });

  // "ᾂ" is the worst case of Unicode: one letter that can be written as four characters.
  it("ends with three points also when its letters were written in four parts", () => {
    const { title } = describeWith({ title: "ᾂ".normalize("NFD").repeat(1_000) });
    expect(title).toBe(`${"ᾂ".normalize("NFC").repeat(499)}…`);
  });

  it.each([
    "",
    "   ",
    "\u200b\u202e",
    "\u0301",
    "\u0301".repeat(600), // so long that three points would end it
    "<br/>",
    "&nbsp;",
    "\u3164",
    "\u2800",
  ])("is the name of the file when the book says only %j", (title) => {
    expect(describeWith({ title }).title).toBe("alice");
  });

  it.each([
    ["Alice.EPUB", "Alice"],
    ["alice.zip", "alice.zip"],
    ["Dr.Who", "Dr.Who"],
    [".epub", ".epub"],
    ["", "?"],
    ["\u200b", "?"],
  ])("from the file name %j is %j", (fileName, title) => {
    expect(describeWith({}, fileName).title).toBe(title);
  });
});

describe("the authors", () => {
  it("are cleaned, and nobody stands there twice or without a name", () => {
    const authors = [" Lewis\nCarroll", "", "John Tenniel", "Lewis Carroll", "\u200b"];
    expect(describeWith({ authors }).authors).toEqual(["Lewis Carroll", "John Tenniel"]);
  });

  it.each(["Tolstoy, Leo", "Peter Smith, John Doe", "Martin Luther King, Jr.", "Вазов, Иван"])(
    "keep the form %j of the file",
    (author) => {
      expect(describeWith({ authors: [author] }).authors).toEqual([author]);
    },
  );

  it("are at most a hundred", () => {
    const authors = Array.from({ length: 1_000 }, (_, i) => `Author ${String(i)}`);
    expect(describeWith({ authors }).authors).toEqual(authors.slice(0, 100));
  });
});

describe("the series", () => {
  it.each([
    [undefined, undefined],
    [{ name: " " }, undefined],
    [{ name: "Alice\n" }, { name: "Alice" }],
    [
      { name: "Alice", number: 1.5 },
      { name: "Alice", number: 1.5 },
    ],
    [
      { name: "Alice", number: 0 },
      { name: "Alice", number: 0 },
    ],
    [{ name: "Alice", number: Number.NaN }, { name: "Alice" }],
    [{ name: "Alice", number: Number.POSITIVE_INFINITY }, { name: "Alice" }],
  ])("%j becomes %j", (series, expected) => {
    expect(describeWith({ series }).series).toEqual(expected);
  });
});

describe("the language", () => {
  it.each([
    ["bg", "bg"],
    [" bg_BG ", "bg-BG"],
    ["EN-us", "en-US"],
    ["bul", "bg"],
    ["eng", "en"],
    ["sr-Cyrl", "sr-Cyrl"],
    ["", undefined],
    [undefined, undefined],
    ["english", undefined],
    ["български", undefined],
    ["und", undefined],
    ["mis", undefined],
    ["mul", undefined],
    ["zxx", undefined],
    ["en-a", undefined],
  ])("%j becomes %j", (language, expected) => {
    expect(describeWith({ language }).language).toBe(expected);
  });
});

/** Texts as files hold them, and worse: any 16-bit units, so also halves of characters, and the pieces that hurt most. */
const anyText = fc
  .array(
    fc.oneof(
      fc.string({ unit: "binary" }),
      fc.nat(0xffff).map((unit) => String.fromCharCode(unit)),
      fc.constantFrom(
        " ",
        "\n",
        "\u0000",
        "\u202e",
        "\u200b",
        "\u200d",
        "\ufe0f",
        "\u0301",
        "\u3164",
      ),
      fc.constantFrom("&amp;", "&nbsp;", "&#x202e;", "&#55357;", "&", "<b>", "<br", "</p>", "<"),
      fc.constantFrom(" ", "я", "\u0323", "😀", "<i ").map((piece) => piece.repeat(200_000)),
    ),
  )
  .map((pieces) => pieces.join(""));

/** What must never reach a screen: a second line, a control character, half a character, another direction. */
const NOT_SHOWN = /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Bidi_Control}]/u;

// When this fails, the message holds a seed and a path. `fc.assert(property, { seed, path, endOnFailure: true })` runs that
// case again; copy the text it ends with into a table above.
it("makes of any metadata a book that can be stored, with a title that can be shown", async () => {
  const anyDescription = fc.record({
    format: fc.constantFrom("epub", "fb2"),
    title: anyText,
    authors: fc.array(anyText, { maxLength: 3 }),
    language: fc.option(fc.oneof(fc.string(), fc.constantFrom("bg", "en-", "zz")), {
      nil: undefined,
    }),
    series: fc.option(fc.record({ name: anyText, number: fc.double() }), { nil: undefined }),
  });
  await fc.assert(
    fc.property(anyDescription, anyText, (said, fileName) => {
      const described = describeBook(said, fileName);
      const book = { ...described, addedAt: 0, isOnShelf: true, isFinished: false };
      expect(BOOK.check({ id: "b", version: 4, ...book }).ok).toBe(true);
      for (const text of [described.title, ...described.authors, described.series?.name ?? "-"]) {
        expect(text).not.toMatch(NOT_SHOWN);
        expect(text).toMatch(/[\p{L}\p{N}\p{P}\p{S}]/u);
        expect(text).toBe(text.trim());
        expect(text.length).toBeLessThanOrEqual(500);
      }
    }),
  );
});
