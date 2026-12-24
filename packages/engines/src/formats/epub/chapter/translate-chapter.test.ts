import { describe, expect, it } from "vitest";
import { bodyOf, chapterOf, openChapters } from "../test/open-made.ts";

/** Returns what becomes of what a book writes into the body of a chapter. The book has a picture, `sea.png`. */
async function translate(body: string): Promise<string> {
  const items = '<item id="sea" href="Pictures/sea.png" media-type="image/png"/>';
  const files = { "OEBPS/Pictures/sea.png": "waves" };
  const page = `<html><head><title>No text of the book</title></head><body>${body}</body></html>`;
  return bodyOf(await chapterOf(await openChapters({ "a.xhtml": page }, { items, files })));
}

describe("a text", () => {
  it.each([
    ["cannot become a tag", "1 &lt; 2 &amp;amp; <![CDATA[<b>]]>", "1 &lt; 2 &amp;amp; &lt;b>"],
    [
      "loses the gaps at both ends",
      "\n <div> <p>One</p> two </div>\n",
      "<div><p>One</p> two</div>",
    ],
    ["keeps a no-break space there", "&nbsp;One", "\u00a0One"],
    ["keeps the first line break of a poem", "x<pre>\nOne</pre>", "x<pre>\n\nOne</pre>"],
    [
      "keeps it also behind a mark that is not written",
      'x<pre><b hidden="" id="q"/>\nOne</pre>',
      "x<pre>\n\nOne</pre>",
    ],
    ["that no reader sees is left out", 'x<p hidden="hidden">1</p><video>2</video>', "x"],
    ["of a field or a button stays", "<button>Send</button>", "<span>Send</span>"],
    ["under a name that HTML does not know stays", "<глава>Едно</глава>", "<span>Едно</span>"],
    [
      "behind which HTML ends all markup stays",
      "<plaintext>a</plaintext><b>b</b>",
      "<pre>a</pre><b>b</b>",
    ],
    ["in a second body stays", "a<body>b</body><p>c</p>", "ab<p>c</p>"],
  ])("%s", async (_, body, expected) => {
    expect(await translate(body)).toBe(expected);
  });
});

it.each([
  ["what a drawing says when nobody can see it", "<svg><desc>1</desc></svg>", "<svg></svg>"],
  ["a drawing by a program", "<canvas>1</canvas>", ""],
  [
    "the brackets around a reading aid",
    "<ruby>a<rp>(</rp><rt>b</rt></ruby>",
    "<ruby>a<rt>b</rt></ruby>",
  ],
  ["the second form of a formula", "<math><annotation>1</annotation></math>", "<math></math>"],
])("leaves out %s", async (_, element, expected) => {
  expect(await translate(`x${element}`)).toBe(`x${expected}`);
});

describe("a table", () => {
  const SOUND =
    "<table><caption>c</caption>\n<tbody><tr><td>1</td> <th>2</th></tr></tbody></table>";

  it("stays one when each part is in its place", async () => {
    expect(await translate(SOUND)).toBe(SOUND);
  });

  it("stays one with all its parts, and with what is left out between them", async () => {
    const written = (rest: string): string =>
      `<table><colgroup><col></colgroup><thead><tr><td>1</td></tr></thead>${rest}<tfoot><tr><td>2</td></tr></tfoot></table>`;
    expect(await translate(written("<script>3</script>"))).toBe(written(""));
  });

  it.each([
    [
      "a text between its cells",
      "<table><tr><td>1</td>x</tr></table>",
      "<div><div><div>1</div>x</div></div>",
    ],
    ["no table around it", "<p>x</p><td>1</td>", "<p>x</p><div>1</div>"],
    [
      "a sound table in a broken one",
      `<table><p>x</p><tr><td>${SOUND}</td></tr></table>`,
      `<div><p>x</p><div><div>${SOUND}</div></div></div>`,
    ],
  ])("becomes boxes, whose text a browser does not move, with %s", async (_, body, expected) => {
    expect(await translate(body)).toBe(expected);
  });
});

describe("a picture", () => {
  it.each([
    [
      "in its attributes",
      '<img src="pictures/SEA.png" width="300" height="50%" alt="Sea"/>',
      ' width="300" height="50%" alt="Sea"',
    ],
    ["nowhere", '<img src="Pictures/sea.png"/>', ""],
  ])(
    "has a name for its address, and the size that the book gives it %s",
    async (_, body, rest) => {
      expect(await translate(body)).toBe(`<img${rest} data-picture="p0">`);
    },
  );

  it("keeps the size that stands in its style, as a rule for a class", async () => {
    const page = '<img class="map" style="width: 5.5ex; height: 2ex" src="a.png"/>';
    const chapter = await chapterOf(await openChapters({ "a.xhtml": page }));
    expect(bodyOf(chapter)).toBe('<img class="map own-style-0">');
    expect(chapter.styles).toEqual([".own-style-0:not(#a#b#c) { width: 5.5ex; height: 2ex }"]);
  });

  it("is found in what old pages use for one", async () => {
    expect(await translate('<embed src="Pictures/sea.png">')).toBe('<img data-picture="p0">');
  });

  it("is found in a drawing and in an object, which shows nothing else then", async () => {
    const drawing = '<svg><image xlink:href="Pictures/sea.png" width="9"/></svg>';
    expect(await translate(drawing)).toBe('<svg><image width="9" data-picture="p0"></image></svg>');
    const object =
      '<object data="Pictures/sea.png">No sea</object><object data="no">No sea</object>';
    expect(await translate(object)).toBe('<img data-picture="p0"><span>No sea</span>');
  });
});

describe("the style of an element", () => {
  const load = async (page: string) => chapterOf(await openChapters({ "a.xhtml": page }));
  const RULE = " { width:5ex }";

  it("has one rule for all that have the same, behind the sheets of the book", async () => {
    const picture = '<img style="width:5ex"/>';
    const chapter = await load(`<style>c{}</style>${picture}${picture}`);
    expect(bodyOf(chapter)).toBe('<img class="own-style-0">'.repeat(2));
    expect(chapter.styles).toEqual(["c{}", `.own-style-0:not(#a#b#c)${RULE}`]);
  });

  it("is left out when it would write a rule for the page", async () => {
    const chapter = await load('<p style="} body{display:none">x</p>');
    expect(bodyOf(chapter)).toBe("<p>x</p>");
    expect(chapter.styles).toEqual([]);
  });

  it.each([
    ["a quote", "a:'(b", "a:'(b'"],
    ["a quote behind a sound one", "a:'b' \\' 'c", "a:'b' \\' 'c'"],
    ["a quote and a mark at its end", "a:'b\\", "a:'b'"],
    ["a quote that a number carries over a line", "a:'\\c\nb", "a:'\\c\nb'"],
    ["brackets in brackets", "a:b((c [d", "a:b((c [d]))"],
    ["a wrong bracket in a right one", "a:b(]", "a:b(])"],
    ["a comment", "a:b /* c", "a:b  "],
    ["an address", "a:url(b.png", "a:none"],
    ["a rule for another sheet", "@import b", " "],
    ["a comment that begins where a rule goes", "a:b/@import x;*c", "a:b/ *c"],
    ["nothing", "a:b(c) [d] 'e\\\\'", "a:b(c) [d] 'e\\\\'"],
  ])("harms no rule behind it when it leaves %s open", async (_, style, closed) => {
    const { styles } = await load(`<p style="${style}">x</p><img style="width:5ex"/>`);
    expect(styles).toEqual([
      `.own-style-0:not(#a#b#c) { ${closed} }\n.own-style-1:not(#a#b#c)${RULE}`,
    ]);
  });
});

describe("an attribute", () => {
  it.each([
    [
      "says what a text is",
      '<p xml:lang="bg" class="a" title="url(1)">',
      '<p lang="bg" class="a" title="url(1)">',
    ],
    ["is not mistaken for one of EPUB", '<ol epub:type="list" type="a">', '<ol type="a">'],
    ["counts once", '<p id="a" ID="b">', '<p id="a">'],
    ["counts once, also a class", '<p class="a" CLASS="b">', '<p class="a">'],
    [
      "is a text also when it speaks of an address",
      '<b alt="url(1)" aria-label="url(2)">',
      '<b alt="url(1)" aria-label="url(2)">',
    ],
    ["ends no value", "<p title='\"&lt;x'>", '<p title="&quot;&lt;x">'],
    [
      "brings no address in a colour",
      '<path fill="u\\72l(#a)" stroke="url(#b)" d="M0"/>',
      '<path d="M0">',
    ],
    ["brings no handler", '<p onclick="run()" OnLoad=run() formaction="x">', "<p>"],
  ])("%s", async (_, element, expected) => {
    expect((await translate(`${element}1`)).split(">")[0]).toBe(expected.slice(0, -1));
  });

  it("of the page is kept, with the language of the book when the page names none", async () => {
    const attributes = async (page: string): Promise<string | undefined> => {
      const { html } = await chapterOf(await openChapters({ "a.xhtml": page }));
      return /<html[^>]*>|/.exec(html.slice(html.indexOf("<html")))?.[0];
    };
    expect(await attributes('<html dir="rtl"><body>a</body></html>')).toBe(
      '<html lang="" dir="rtl">',
    );
    expect(await attributes('<html xml:lang="bg" lang="en">a</html>')).toBe('<html lang="bg">');
  });
});
