import { describe, expect, it } from "vitest";
import { bodyOf, chapterOf } from "@app/engines/books/kit";
import { openParts } from "./test/open-fb2.ts";

/** Returns what becomes of what a section holds. */
async function translate(section: string): Promise<string> {
  const book = await openParts({ bodies: `<body><section id="s">${section}</section></body>` });
  const body = bodyOf(await chapterOf(book));
  const start = '<div><section id="s">';
  expect(body.startsWith(start)).toBe(true);
  return body.slice(start.length, -"</section></div>".length);
}

it.each([
  [
    "a title of two lines",
    "<title><p>Part One</p><empty-line/><p>The sea</p></title>",
    '<h2 class="title">Part One<br>The sea</h2>',
  ],
  ["a title without a paragraph", "<title>One</title>", '<h2 class="title">One</h2>'],
  [
    "a poem",
    "<poem><title><p>Sea</p></title><stanza><v>One</v><v>Two</v></stanza><text-author>Mira</text-author></poem>",
    '<div class="poem"><h2 class="title">Sea</h2><div class="stanza"><p class="v">One</p><p class="v">Two</p></div><p class="text-author">Mira</p></div>',
  ],
  [
    "a quotation",
    "<cite><p>Sea</p><empty-line/></cite>",
    '<blockquote class="cite"><p>Sea</p><div class="empty-line"></div></blockquote>',
  ],
  [
    "words with a weight of their own",
    "<p><emphasis>a</emphasis><strong>b</strong><strikethrough>c</strikethrough><sup>d</sup></p>",
    "<p><em>a</em><strong>b</strong><s>c</s><sup>d</sup></p>",
  ],
  [
    "the name of a style, which is no style",
    '<p style="sea">a<style name="big">b</style></p>',
    "<p>a<span>b</span></p>",
  ],
  [
    "a table",
    '<table><tr><th colspan="2" align="left">a</th></tr><tr><td>b</td><td>c</td></tr></table>',
    '<table><tr><th colspan="2" align="left">a</th></tr><tr><td>b</td><td>c</td></tr></table>',
  ],
  ["another language", '<p xml:lang="bg">море</p>', '<p lang="bg">море</p>'],
  [
    "a picture that is not there",
    '<image l:href="#no.png" alt="Sea"/>',
    '<div class="picture"><img alt="Sea"></div>',
  ],
  ["a link out of the book", '<p><a l:href="https://example.com">a</a></p>', "<p><a>a</a></p>"],
  [
    "an element that nobody knows",
    "<verse>a</verse><p><big>b</big></p>",
    "<div>a</div><p><span>b</span></p>",
  ],
])("writes %s as HTML", async (_, section, expected) => {
  expect(await translate(section)).toBe(expected);
});

describe("a section in a section", () => {
  it("has a smaller title, down to the smallest that HTML has", async () => {
    const deep = (level: number): string =>
      `<section id="s${String(level)}"><title><p>t</p></title>${level < 8 ? deep(level + 1) : ""}</section>`;
    const book = await openParts({ bodies: `<body>${deep(1)}</body>` });
    const headings = bodyOf(await chapterOf(book)).match(/<h\d/g);
    expect(headings).toEqual(["<h2", "<h3", "<h4", "<h5", "<h6", "<h6", "<h6", "<h6"]);
  });
});

it("writes a note with its number beside it, and not as a heading", async () => {
  const notes = '<section id="n1"><title><p>1</p></title><p>Salt.</p></section>';
  const book = await openParts({
    bodies: `<body><section><p>a</p></section></body><body name="notes">${notes}</body>`,
  });
  expect(bodyOf(await chapterOf(book, 1))).toBe(
    '<div><section id="n1" class="note-text"><p class="note-title">1</p><p>Salt.</p></section></div>',
  );
});
