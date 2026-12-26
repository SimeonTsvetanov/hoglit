import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { attributeOf, elementsIn, type MarkupElement, textOf } from "./markup.ts";
import { readHtml, readMarkup } from "./read-markup.ts";

const read = (text: string): MarkupElement => readMarkup(text);
/** Writes a tree in one short line: `a(b "text")`. */
const outline = ({ name, content }: MarkupElement): string =>
  `${name}(${content.map((part) => (typeof part === "string" ? JSON.stringify(part) : outline(part))).join(" ")})`;

describe("readMarkup", () => {
  it.each([
    ["nested elements and their text", "<a>one<b>two</b>three</a>", '(a("one" b("two") "three"))'],
    ["an element that is closed at once", "<a><b/><c /></a>", "(a(b() c()))"],
    ["names without their prefix", "<dc:title>T</dc:title>", '(title("T"))'],
    ["a closing character in a value", `<a t="1>2" u='">'>x</a>`, '(a("x"))'],
    ["text that is written as it is", "<a><![CDATA[1 < 2 &amp; 3]]></a>", '(a("1 < 2 &amp; 3"))'],
    ["comments and instructions, which it leaves out", "<?xml v?><!-- <b> --><a/>", "(a())"],
    ["a document type with a list in it", '<!DOCTYPE a [<!ENTITY x "><">]><a/>', "(a())"],
    ["a document type without one", '<!DOCTYPE html PUBLIC "-//W3C"><a>[</a>', '(a("["))'],
    ["a character that begins no tag", "<a>1 < 2</a>", '(a("1 " "<" " 2"))'],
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

  // A reader that looks through the rest of the file again at every character needs hours for these, not milliseconds.
  it.each([
    ["beginnings of comments", "<!-- <!--"],
    ["beginnings of tags", "<a "],
    ["quotes that nobody closes", `<a b="`],
    ["beginnings of a document type", "<!DOCTYPE a ["],
    ["ends of elements that are not open", "<a></b>"],
    ["characters by name", "&#&amp"],
  ])("reads a long row of %s in a moment", (_, piece) => {
    const start = performance.now();
    const tree = read(piece.repeat(200_000));
    for (const element of elementsIn(tree, "a").slice(0, 10)) attributeOf(element, "z");
    expect(performance.now() - start).toBeLessThan(5000);
  });

  it("gives a tree for any text", async () => {
    const characters = fc.constantFrom(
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
      fc.property(fc.array(characters, { maxLength: 60 }), (some) => {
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
    ["with spaces and a line break around the equals sign", '<a id\n =  "x">', "id", "x"],
    ["behind a prefix", '<a opf:role="aut">', "role", "aut"],
    ["that is empty", '<a id="">', "id", ""],
    [
      "with characters written by name or number",
      '<a id="&lt;&#1078;&#x416;&quot;">',
      "id",
      '<жЖ"',
    ],
    ["and not one whose name only ends the same", '<a xid="n" id="x">', "id", "x"],
    ["and not one inside another value", `<a title=' id="n"' id="x">`, "id", "x"],
    ["that is missing", "<a>", "id", undefined],
  ])("finds a value %s", (_, text, name, expected) => {
    expect(attributeOf(first(text), name)).toBe(expected);
  });

  it("leaves a number or a name that is no character as it is written", () => {
    expect(textOf(read("&#x110000;&#9999999;&sea;"))).toBe("&#x110000;&#9999999;&sea;");
  });

  it.each([
    ["by a name of HTML", "&nbsp;&mdash;&Omega;&omega;&hearts;", "\u00a0—Ωω♥"],
    ["by a number of Windows", "&#151;&#x93;", "—“"],
    ["as a character that cannot be one", "&#0;&#xD800;", "\ufffd\ufffd"],
  ])("reads a character written %s", (_, text, expected) => {
    expect(textOf(read(text))).toBe(expected);
  });

  it("reads one endless word in a moment", () => {
    const start = performance.now();
    attributeOf(first(`<a ${"b".repeat(1_000_000)}>`), "id");
    attributeOf(first(`<a ${"b:".repeat(500_000)}>`), "id");
    attributeOf(first(`<a b${" ".repeat(100_000)}>`), "id");
    expect(performance.now() - start).toBeLessThan(5000);
  });
});

describe("readHtml", () => {
  it.each([
    ["names in capitals", "<P>a<B>b</b></P>", '(p("a" b("b")))'],
    ["an element that needs no end", "<p>a<br>b<img src=x>c</p>", '(p("a" br() "b" img() "c"))'],
    ["a program with a character of a tag in it", "<script>a<b</script>c", '(script("a<b") "c")'],
    [
      "a style that hides from old programs",
      "<style>/*<![CDATA[*/p{}/*]]>*/</style>",
      '(style("/**/p{}/**/"))',
    ],
    ["a program without an end", "<script>a<p>b</p>", '(script() "a" p("b"))'],
    ["a head that nobody closed", "<head><title>t<body>a", '(head(title("t")) body("a"))'],
    [
      "a head that nobody closed, in a page without a body",
      "<head><link><style>s</style><title>t</title><p>a",
      '(head(link() style("s") title("t")) p("a"))',
    ],
    ["lines that nobody closed", "<ol><li>a<li>b</ol>c", '(ol(li("a") li("b")) "c")'],
    [
      "lines in a line",
      "<ol><li>a<ol><li>b<li>c</ol><li>d",
      '(ol(li("a" ol(li("b") li("c"))) li("d")))',
    ],
    [
      "lines in a list of old HTML in a line",
      "<ul><li>a<menu><li>b</menu>c<dir><li>d</dir>e</ul>",
      '(ul(li("a" menu(li("b")) "c" dir(li("d")) "e")))',
    ],
  ])("reads %s", (_, text, expected) => {
    expect(outline(readHtml(text))).toBe(expected);
  });

  it("reads a long row of programs without an end in a moment", () => {
    const start = performance.now();
    readHtml("<script>".repeat(200_000));
    expect(performance.now() - start).toBeLessThan(5000);
  });

  it("reads many elements deep in others about as fast as beside each other", () => {
    /** The best of three, because a busy computer can slow down any one of them. */
    const timeAt = (depth: number): number => {
      const text = "<div>".repeat(depth) + "<b/>".repeat(500_000);
      const times = [1, 2, 3].map(() => {
        const start = performance.now();
        readHtml(text);
        return performance.now() - start;
      });
      return Math.min(...times);
    };
    expect(timeAt(98)).toBeLessThan(5 * timeAt(1));
  });

  it("finds a value without quotes, and an attribute without a value", () => {
    const [element] = elementsIn(readHtml("<nav hidden id=x>"), "nav");
    expect(element && [attributeOf(element, "hidden"), attributeOf(element, "id")]).toEqual([
      "",
      "x",
    ]);
  });
});

describe("textOf", () => {
  it("gives the text of all elements inside, but not of those left out", () => {
    const tree = read("<p>one <b>two</b><script>three</script></p>");
    expect(textOf(tree)).toBe("one twothree");
    expect(textOf(tree, ["script"])).toBe("one two");
  });
});
