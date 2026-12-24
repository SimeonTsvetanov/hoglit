// Chapters in which anything can stand anywhere, for the property tests here and for the same question to a real browser.
import * as fc from "fast-check";
import { attributeOf, type MarkupElement } from "../markup/markup.ts";
import { readHtml } from "../markup/read-markup.ts";

/** Elements that a browser reads in many ways: boxes, parts of tables, drawings, and those that swallow what follows. */
const NAMES =
  "p div b a table caption colgroup col thead tbody tfoot tr td th pre svg li ol h1 span script style title select option textarea button " +
  "plaintext xmp noscript iframe template form body html head frameset image math глава " +
  "ruby rt rp desc canvas video embed object " +
  "article aside blockquote center cite code dd dl dt em figcaption figure footer header i main nav q section sub sup u";

const PIECES: readonly string[] = [
  ...NAMES.split(" ").flatMap((name) => [`<${name}>`, `</${name}>`, `<${name}/>`]),
  ...["<br>", "</br>", "<hr/>", "<input>", "<!--", "-->", "<![CDATA["],
  ...['<img src="a.png" alt="x">', '<p hidden="">', '<a href="#x" id="x">', '<td style="a:b">'],
  ...["море", "sea ", "\n", "  ", "\u00ad", "\u00a0", "😀", "<", "]]>"],
  // Rows that chance alone seldom makes, and that a browser reads in a way of its own.
  ...["<pre>\nsea", "<table><tr><td>sea</td>", "<table><tr>sea", "</td>море</tr></table>"],
  "<table><tfoot>sea<tr><td>sea</td></tr></tfoot></table>",
  ...["&amp;", "&lt;b&gt;", "&nbsp;", "&#13;", "&#0;", "&#150;", "&sea;"],
];

/** Makes the text of a chapter out of such pieces in any order. */
export const randomChapter: fc.Arbitrary<string> = fc
  .array(fc.constantFrom(...PIECES), { maxLength: 40 })
  .map((pieces) => pieces.join(""));

/**
 * The elements whose text no reader sees. Written by hand once more, and not taken from `html-names.ts`: a word too many there
 * would lose a text of every book, and a test that uses the same list would not see it.
 */
const UNSEEN: ReadonlySet<string> = new Set(
  "head title script style template iframe frameset video canvas desc rp".split(" "),
);

/** Returns what a reader has to see of such a chapter: the text of its file, without what is hidden and the gaps at both ends. */
export function textForReaders(chapter: string): string {
  const textIn = (node: MarkupElement | string): string => {
    if (typeof node === "string") return node;
    if (UNSEEN.has(node.name) || attributeOf(node, "hidden") !== undefined) return "";
    return node.content.map(textIn).join("");
  };
  return textIn(readHtml(chapter)).replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g, "");
}
