// The cleaning by itself: one test for each family of tricks, what may stay, and any mixture of it all.
//
// Playwright's own `test`: a browser writes to the console when it only reads a handler into a page without a window.
import type { ChapterDocument } from "@app/core/contracts";
import { SOUND_BOOKS } from "@app/samples";
import { expect, type Page, test } from "@playwright/test";
import * as fc from "fast-check";
import { showChapter } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";
import { readSampleFiles } from "./sample-files.ts";

const OUT = "https://hostile.invalid";

test.beforeEach(async ({ page }) => {
  await openPage(page, { hasPolicy: true });
});

const clean = (page: Page, chapter: Partial<ChapterDocument>) =>
  page.evaluate((dirty) => window.bookPages.clean(dirty), { html: "", styles: [], ...chapter });

/** Each family of tricks in the text: what a chapter holds, and what is left of it. */
const TRICKS: readonly (readonly [family: string, dirty: string, left: string])[] = [
  ["a script", `<p>a<script>x()</script><script src="${OUT}/a"></script>b</p>`, "<p>ab</p>"],
  ["a handler", '<p onclick="x()" ONMOUSEOVER="x()" class="c">a</p>', '<p class="c">a</p>'],
  [
    "a link that is a script or leads out",
    `<a href="java&#9;script:x()" id="i">a</a><a href="${OUT}" target="_top" ping="${OUT}" download="">b</a>`,
    '<a id="i">a</a><a>b</a>',
  ],
  [
    "a picture from outside, and one with a wrong name",
    `<img src="${OUT}" srcset="${OUT} 2x" alt="a (b) \\ c" width="3" data-picture="p-1"><img data-picture="../p">`,
    '<img alt="a (b) \\ c" width="3" data-picture="p-1"><img>',
  ],
  [
    "a page inside the page",
    `<iframe srcdoc="<script>x()</script>">a</iframe><object data="${OUT}"><p>b</p></object><embed src="${OUT}">c`,
    "<p>b</p>c",
  ],
  [
    "a film or a sound",
    `<video src="${OUT}" poster="${OUT}" autoplay><source src="${OUT}">a</video><audio src="${OUT}"></audio>`,
    "a",
  ],
  [
    "a form",
    `<form action="${OUT}"><label>a <input name="secret"></label><button formaction="${OUT}">b</button></form>`,
    "a b",
  ],
  [
    "a new base, a page that leads away by itself, a file asked for early",
    `a<base href="${OUT}"><meta http-equiv="refresh" content="0; url=${OUT}"><link rel="preload" href="${OUT}">`,
    "a",
  ],
  [
    "a script, a link, a picture and a colour from outside in a drawing",
    `<svg onload="x()"><script>x()</script><a xlink:href="javascript:x()"><text y="5">a</text></a>` +
      `<image xlink:href="${OUT}" href="${OUT}" width="9" data-picture="p2"></image><use href="${OUT}"></use>` +
      `<rect fill="url(${OUT})" stroke="url(#sky)" mask="u\\72l(${OUT})" x="1"></rect></svg>`,
    '<svg><text y="5">a</text><image width="9" data-picture="p2"></image><rect stroke="url(#sky)" x="1"></rect></svg>',
  ],
  [
    "an animation that writes an address later",
    `<svg><image><set attributeName="href" to="${OUT}"></set><animate attributeName="href" values="${OUT}"></animate></image></svg>`,
    "<svg><image></image></svg>",
  ],
  [
    "a link or a page inside a formula",
    `<math href="javascript:x()"><mi xlink:href="${OUT}" mathvariant="bold">a</mi><semantics><annotation-xml encoding="text/html"><p onclick="x()">b</p></annotation-xml></semantics></math>`,
    '<math><mi mathvariant="bold">a</mi><semantics></semantics></math>',
  ],
  [
    "a name that takes the place of a part of the page",
    '<img name="body"><form name="adoptedStyleSheets"><img id="i" name="defaultView"></form>',
    '<img><img id="i">',
  ],
  [
    "a name that takes the place of what we ask an element",
    '<form><input name="before"><img id="firstChild"><p>a</p><button name="remove">b</button></form>c',
    '<img id="firstChild"><p>a</p>bc',
  ],
  [
    "an element that nobody knows",
    '<x-reader onready="x()">a</x-reader><marquee onstart="x()">b</marquee><noscript><b>c</b></noscript>',
    "ab<b>c</b>",
  ],
  ["a part that is hidden from us", `<template><img src="${OUT}" onerror="x()"></template>a`, "a"],
  [
    "a script and a handler in a text inside a drawing",
    '<svg><foreignObject width="9" onclick="x()"><p onclick="x()">a<script>x()</script></p></foreignObject></svg>',
    '<svg><foreignObject width="9"><p>a</p></foreignObject></svg>',
  ],
  [
    "a set of frames in the place of the text",
    `<frameset onload="x()"><frame src="${OUT}"></frameset>`,
    "",
  ],
];

for (const [family, html, left] of TRICKS) {
  test(`takes out ${family}`, async ({ page }) => {
    expect(await clean(page, { html })).toMatchObject({ html: left, bodyAttributes: [] });
  });
}

test("keeps of the whole page its language, direction and classes, and the style of its body", async ({
  page,
}) => {
  const html = `<html lang="bg" dir="ltr" class="k" onload="x()"><body onload="x()" background="${OUT}" style="color: red">a`;
  const cleaned = await clean(page, { html });
  expect(cleaned.root).toEqual({ lang: "bg", dir: "ltr", className: "k" });
  expect(cleaned.ownStyles).toEqual(["color: red;"]);
  expect(cleaned.bodyAttributes).toEqual([]);
});

test("a name of the book does not hide what the whole page says", async ({ page }) => {
  const html = '<html lang="bg"><p>a</p><img name="documentElement" lang="fr">';
  const cleaned = await clean(page, { html });
  expect(cleaned.root.lang).toBe("bg");
  expect(cleaned.html).toBe('<p>a</p><img lang="fr">');
});

test("keeps a language that is written as in XHTML", async ({ page }) => {
  const html = '<html xml:lang="bg"><p xml:lang="fr">a</p><p xml:lang="de" lang="en">b</p>';
  const cleaned = await clean(page, { html });
  expect(cleaned.root.lang).toBe("bg");
  expect(cleaned.html).toBe('<p lang="fr">a</p><p lang="en">b</p>');
});

/** Declarations that ask for an address, each in another way of writing. */
const STYLES_THAT_ASK = [
  `background: url(${OUT})`,
  `background-image: URL("${OUT}")`,
  `background-image: image-set("${OUT}" 1x)`,
  `background-image: -webkit-image-set(url("${OUT}") 1x)`,
  `--address: url(${OUT})`,
  `background: var(--address, url(${OUT}))`,
  `border-image: url(${OUT}) 1`,
  `content: url(${OUT})`,
  `cursor: url(${OUT}), auto`,
  `filter: url(${OUT}#a)`,
  `list-style: url(${OUT})`,
  `mask: url(${OUT}#a)`,
  `clip-path: url("${OUT}#a")`,
];

test("takes out each style that asks for an address, and keeps the one beside it", async ({
  page,
}) => {
  for (const style of STYLES_THAT_ASK) {
    const { styles, ownStyles } = await clean(page, {
      html: `<p style='color: red; ${style}'>a</p>`,
      styles: [`p { color: red; ${style} }`, `@media all { p { color: red; ${style} } }`],
    });
    // Of a short form such as `background` the other parts may stay.
    for (const left of [...styles, ...ownStyles]) {
      expect(left, style).toContain("color: red");
      expect(left, style).not.toMatch(/url|image-set|var|hostile|address/i);
    }
  }
});

test("does not even read styles in which the name of an address is hidden", async ({ page }) => {
  const style = `color: red; background-image: u\\72l(${OUT})`;
  const cleaned = await clean(page, {
    html: `<p style="${style}">a</p>`,
    styles: [`p { ${style} }`],
  });
  expect(cleaned.styles).toEqual([""]);
  expect(cleaned.ownStyles).toEqual([]);
});

test("keeps only rules for elements, also inside others", async ({ page }) => {
  const rules =
    `@import "${OUT}"; @namespace a "${OUT}"; @font-face { font-family: a; src: url(${OUT}) } ` +
    `@keyframes a { from { background: url(${OUT}) } } @layer a { p { background: url(${OUT}) } } ` +
    "p { color: red }";
  const [plain, nested] = (
    await clean(page, {
      styles: [rules, "@media (min-width: 1px) { @supports (color: red) { p { color: red } } }"],
    })
  ).styles;
  expect(plain).toBe((await clean(page, { styles: ["p { color: red }"] })).styles[0]);
  expect(nested).toMatch(/@media.*@supports.*p \{ color: red; \}/s);
});

/** Each of them kills Chromium when it stands 20,000 times in each other. The later ones hide that from a careless reader. */
const DEEP_LEVELS = [
  "p{color:red;",
  "@media all{",
  ":not(p",
  "p{/*}*/",
  "p{a:\\;url(/*)}*/);",
  "p{a:\0url(/*)}*/);",
  "p{a:<!--url(/*);",
  'p{a:url(\u00a0"/*);',
  'p{a:"\\7\n}/*"*/;',
];

test("refuses a style sheet that would kill the browser", async ({ page }) => {
  for (const level of DEEP_LEVELS) {
    expect((await clean(page, { styles: [level.repeat(20_000)] })).styles, level).toEqual([""]);
  }
});

test("shows a chapter whose rules would multiply each other", async ({ page }) => {
  // Each level multiplies the names of the one around it by 20. Reading that is quick; using it holds the browser.
  for (const names of ["& ".repeat(20), `${"p,".repeat(20)}b`]) {
    const style = `p { color: red; ${`${names} {`.repeat(9)} color: red`;
    expect((await clean(page, { styles: [style] })).styles).toEqual(["p { color: red; }"]);
    await showChapter(
      page,
      `<html><head><style>${style}</style></head><body><p>a</p></body></html>`,
    );
  }
});

test("refuses a style that would hold the browser, wherever it stands", async ({ page }) => {
  // Each `color-mix(` inside another doubles the time that Chromium needs: 30 of them take minutes.
  const style = `color: ${"color-mix(in srgb, ".repeat(30)}`;
  const { styles, ownStyles, html } = await clean(page, {
    html: `<p style="${style}">a</p><svg><rect fill="${style.slice(7)}"></rect></svg>`,
    styles: [`p { ${style}`],
  });
  expect({ styles, ownStyles, html }).toEqual({
    styles: [""],
    ownStyles: [],
    html: "<p>a</p><svg><rect></rect></svg>",
  });
});

test("keeps a style that only calculates, or leads to another part of the page", async ({
  page,
}) => {
  const kept = [
    'fill: url("#sky")',
    "width: calc(100% - 2em)",
    "color: rgb(1, 2, 3)",
    "background-image: linear-gradient(red, blue)",
  ];
  for (const style of kept) {
    const [left] = (await clean(page, { styles: [`p { ${style} }`] })).styles;
    expect(left).toContain(style.split(":")[0]);
  }
});

test("takes 20,000 unknown elements out of a chapter in a moment", async ({ page }) => {
  // Word leaves an <o:p> in each paragraph. All go in 0.1 s; with a range for each of them it took longer than 10.
  const time = await page.evaluate((html) => {
    const start = performance.now();
    window.bookPages.clean({ html, styles: [] });
    return performance.now() - start;
  }, "<p>a <o:p>b</o:p></p>".repeat(20_000));
  expect(time).toBeLessThan(2_000);
});

test("changes no letter in any chapter of a sound book", async ({ page }) => {
  for (const book of SOUND_BOOKS) {
    const files = readSampleFiles(book);
    const chapters = Object.keys(files).filter((path) => path.endsWith("html"));
    const changed = await page.evaluate((opening) => window.bookPages.findChangedTexts(opening), {
      files,
      chapters,
    });
    expect(changed, book).toEqual([]);
  }
});

/** Pieces of tricks. In any order they make markup that no writer had in mind. */
const PIECES = [
  ...TRICKS.map(([, dirty]) => dirty),
  "<p>",
  "</p>",
  "<table><td>",
  "</table>",
  "<svg>",
  "</svg>",
  "<math><mtext>",
  "</math>",
  "<style>",
  "</style>",
  "<title>",
  "</title>",
  "<template>",
  "</template>",
  "<select>",
  "<!--",
  "-->",
  "<foreignObject>",
  '"',
  "'",
  ">",
  "<noscript>",
  "</noscript>",
  "<textarea>",
  "</textarea>",
  "<![CDATA[",
  "]]>",
  "<body onload=x()>",
  "text",
];

test("leaves nothing that runs or leads out, whatever the mixture", async ({ page }) => {
  await fc.assert(
    fc.property(fc.array(fc.constantFrom(...PIECES), { maxLength: 12 }), async (pieces) => {
      const found = await page.evaluate(
        (html) => window.bookPages.cleanAndSearch(html),
        pieces.join(""),
      );
      expect(found).toEqual([]);
    }),
    { numRuns: 300 },
  );
});
