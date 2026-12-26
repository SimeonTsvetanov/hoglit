import { describe, expect, it } from "vitest";
import { bodyOfText, contentsOf, openPlain } from "./test/open-plain.ts";

/** Returns what becomes of lines under the head of a book. */
async function translate(lines: string): Promise<string> {
  const body = await bodyOfText(`|\tThe sea\n\n${lines}`);
  const start = '<h1 id="hoglit-title-1">The sea</h1>';
  expect(body.startsWith(start)).toBe(true);
  return body.slice(start.length);
}

it("names the authors and the title", async () => {
  expect(
    await openPlain("|\tMira Hill, Ivan Vale\n|\tThe sea\n|\tA tale\n\n\tOnce."),
  ).toMatchObject({
    format: "sfb",
    title: "The sea. A tale",
    authors: ["Mira Hill", "Ivan Vale"],
  });
});

it.each([
  [
    "a paragraph with marks",
    "\tOne __two__ _three_ a_b_c.",
    "<p>One <strong>two</strong> <em>three</em> a_b_c.</p>",
  ],
  [
    "one empty line for many",
    "\tOne\n\n\n\tTwo\n\n",
    '<p>One</p><div class="empty-line"></div><p>Two</p><div class="empty-line"></div>',
  ],
  [
    "a poem",
    "P>\n\tOne\n\n\tTwo\nP$",
    '<div class="poem"><p>One</p><div class="empty-line"></div><p>Two</p></div>',
  ],
  [
    "an epigraph that is signed",
    "E>\n\tOne\n@\tMira\nE$",
    '<blockquote class="epigraph"><p>One</p><p class="signed">Mira</p></blockquote>',
  ],
  [
    "a block in a block, both without an end",
    "C>\nP>\n\tOne",
    '<blockquote class="cite"><div class="poem"><p>One</p></div></blockquote>',
  ],
  ["the end of a block that never began", "P$\n\tOne", "<p>One</p>"],
  ["a block that nobody knows", "X>\n\tOne\nX$", '<div class="block"><p>One</p></div>'],
  ["lines whose spaces count", "F\ta  b\nF\tc", "<pre>a  b\nc</pre>"],
  [
    "a small title and a line between two parts",
    "#\tOne\n\t* * *",
    '<p class="subtitle">One</p><p class="break">* * *</p>',
  ],
  ["a mark of a title without its tab as nothing", ">>\n\tOne", "<p>One</p>"],
  [
    "nothing of what is for programs",
    "I>\n$id = 1\n\tFrom [[http://a.example|a shelf]]\nI$",
    '<div class="about-edition"><p>From a shelf</p></div>',
  ],
  ["what stands under a picture", "\t{img:sea.png|#The sea}", "<p>The sea</p>"],
])("writes %s", async (_, lines, expected) => {
  expect(await translate(lines)).toBe(expected);
});

describe("a note", () => {
  it("stands at the end of its chapter, and the asterisk leads to it", async () => {
    const book = await openPlain(
      "|\tThe sea\n>\tOne\n\tA mile*.\n\t[* 1852 metres,\n\tof course.]\n\tMore.\n>\tTwo\n\tEnd*.",
    );
    const { html } = await book
      .loadChapter(0)
      .then((read) => (read.ok ? read.value : { html: "" }));
    expect(html).toMatch(/A mile<a class="note" data-link="[^"]+">\*<\/a>\./);
    expect(html).toContain(
      '<p>More.</p><div class="notes"><div id="hoglit-note-1" class="note-text"><p class="note-title">*</p><p>1852 metres,</p><p>of course.</p></div></div>',
    );
  });

  it("is none where no line answers the asterisk", async () => {
    expect(await translate("\tFive*.")).toBe("<p>Five*.</p>");
  });
});

it("cuts at the titles, joins those of several lines and leaves out an empty one", async () => {
  const text = "|\tThe sea\n>\tPart One\n>\tThe shore\n\n>>\tI\n\tWaves.\n>>\t\n>>\tII\n\tSand.\n";
  expect(await contentsOf(text)).toEqual([
    ["Part One The shore", 0, 0],
    ["I", 1, 0],
    ["II", 1, 0],
  ]);
});
