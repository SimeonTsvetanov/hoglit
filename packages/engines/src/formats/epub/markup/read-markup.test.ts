import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { attributeOf, elementsIn, type MarkupElement, textOf } from "./markup.ts";
import { readMarkup } from "./read-markup.ts";

const read = (text: string): MarkupElement => readMarkup(text);
/** Writes a tree in one short line: `a(b "text")`. */
const outline = ({ name, content }: MarkupElement): string =>
  `${name}(${content.map((part) => (typeof part === "string" ? JSON.stringify(part) : outline(part))).join(" ")})`;

describe("readMarkup", () => {
  it.each([
    ["nested elements and their text", "<a>one<b>two</b>three</a>", '(a("one" b("two") "three"))'],
    ["an element that is closed at once", "<a><b/><c /></a>", "(a(b() c()))"],
    ["names without their prefix", "<dc:title>T</dc:title>", '(title("T"))'],
    ["a closing sign in a value", `<a t="1>2" u='">'>x</a>`, '(a("x"))'],
    ["text that is written as it is", "<a><![CDATA[1 < 2 &amp; 3]]></a>", '(a("1 < 2 &amp; 3"))'],
    ["comments and instructions, which it leaves out", "<?xml v?><!-- <b> --><a/>", "(a())"],
    ["a document type with a list in it", '<!DOCTYPE a [<!ENTITY x "><">]><a/>', "(a())"],
    ["a document type without one", '<!DOCTYPE html PUBLIC "-//W3C"><a>[</a>', '(a("["))'],
    ["a sign that begins no tag", "<a>1 < 2</a>", '(a("1 " "<" " 2"))'],
    ["an element that nobody closed", "<a><b>x</a><c/>", '(a(b("x")) c())'],
    ["an end that nothing began", "</b><a>x</z></a>", '(a("x"))'],
    ["a tag in Bulgarian letters", "<глава>едно</глава>", '(глава("едно"))'],
    ["a tag without an end", '<a>x<b c="d', '(a("x" b()))'],
    ["a comment without an end", "<a>x<!-- y", '(a("x"))'],
    ["no markup at all", "just words", '("just words")'],
    ["nothing", "", "()"],
  ])("reads %s", (_, text, expected) => {
    expect(outline(read(text))).toBe(expected);
  });

  it("puts no element deeper than 100, and stays able to walk a file that is nested deeper", () => {
    const tree = read(`${"<a>".repeat(100_000)}deep`);
    expect(elementsIn(tree, "a")).toHaveLength(100_000);
    let depth = 0;
    for (let next = tree.content[0]; typeof next === "object"; next = next.content[0]) depth += 1;
    expect(depth).toBe(100);
    expect(textOf(tree)).toBe("deep");
  });

  it("stops after a million tags", () => {
    expect(read("<a/>".repeat(1_000_001)).content).toHaveLength(1_000_000);
  });

  it("grows no text out of entities that a file declares", () => {
    const bomb = '<!DOCTYPE a [<!ENTITY x "xxxxxxxx"><!ENTITY y "&x;&x;">]><a>&y;</a>';
    expect(textOf(read(bomb))).toBe("&y;");
  });

  // A reader that looks through the rest of the file again at every sign needs hours for these, not milliseconds.
  it.each([
    ["beginnings of comments", "<!-- <!--"],
    ["beginnings of tags", "<a "],
    ["quotes that nobody closes", `<a b="`],
    ["beginnings of a document type", "<!DOCTYPE a ["],
    ["ends of elements that are not open", "<a></b>"],
    ["signs by name", "&#&amp"],
  ])("reads a long row of %s in a moment", (_, piece) => {
    const start = performance.now();
    const tree = read(piece.repeat(200_000));
    for (const element of elementsIn(tree, "a").slice(0, 10)) attributeOf(element, "z");
    expect(performance.now() - start).toBeLessThan(5000);
  });

  it("gives a tree for any text", async () => {
    const signs = fc.constantFrom(
      "<",
      ">",
      "/",
      "!",
      "?",
      "[",
      "]",
      "&",
      "#",
      ";",
      '"',
      "=",
      "a",
      " ",
      "-",
    );
    await fc.assert(
      fc.property(fc.array(signs, { maxLength: 60 }), (some) => {
        expect(() => textOf(read(some.join("")))).not.toThrow();
      }),
    );
  });
});

describe("attributeOf", () => {
  const first = (text: string): MarkupElement => read(text).content[0] as MarkupElement;

  it.each([
    ["in double quotes", '<a id="x">', "id", "x"],
    ["in single quotes", "<a id='x'>", "id", "x"],
    ["with spaces and a line break around the sign", '<a id\n =  "x">', "id", "x"],
    ["behind a prefix", '<a opf:role="aut">', "role", "aut"],
    ["that is empty", '<a id="">', "id", ""],
    ["with signs written by name or number", '<a id="&lt;&#1078;&#x416;&quot;">', "id", '<жЖ"'],
    ["and not one whose name only ends the same", '<a xid="n" id="x">', "id", "x"],
    ["and not one inside another value", `<a title=' id="n"' id="x">`, "id", "x"],
    ["that is missing", "<a>", "id", undefined],
  ])("finds a value %s", (_, text, name, expected) => {
    expect(attributeOf(first(text), name)).toBe(expected);
  });

  it("leaves a number that is no sign as it is written", () => {
    expect(textOf(read("&#x110000;&#9999999;&nbsp;"))).toBe("&#x110000;&#9999999;&nbsp;");
  });

  it("reads one endless word in a moment", () => {
    const start = performance.now();
    attributeOf(first(`<a ${"b".repeat(1_000_000)}>`), "id");
    attributeOf(first(`<a ${"b:".repeat(500_000)}>`), "id");
    attributeOf(first(`<a b${" ".repeat(100_000)}>`), "id");
    expect(performance.now() - start).toBeLessThan(5000);
  });
});

describe("textOf", () => {
  it("gives the text of all elements inside, but not of those left out", () => {
    const tree = read("<p>one <b>two</b><script>three</script></p>");
    expect(textOf(tree)).toBe("one twothree");
    expect(textOf(tree, ["script"])).toBe("one two");
  });
});
