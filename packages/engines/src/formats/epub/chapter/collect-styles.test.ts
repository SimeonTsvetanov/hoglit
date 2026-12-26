import { expect, it } from "vitest";
import { chapterOf } from "@app/engines/books/kit";
import { openChapters } from "../test/open-made.ts";

/** Returns the style sheets of a chapter with this head, in a book with these files. */
async function stylesOf(head: string, files: Readonly<Record<string, string>>) {
  const book = await openChapters({ "a.xhtml": `<head>${head}</head><p>One</p>` }, { files });
  return (await chapterOf(book)).styles;
}

const link = (address: string, rest = ""): string =>
  `<link rel="stylesheet" href="${address}"${rest}/>`;

it("gives the sheets in the order in which they count, those that a sheet names before it", async () => {
  const files = { "OEBPS/css/a.css": '@import "b.css"; a{}', "OEBPS/css/b.css": "b{}" };
  expect(await stylesOf(`${link("css/a.css")}<style>c{}</style>`, files)).toEqual([
    "b{}",
    "  a{}",
    "c{}",
  ]);
});

it("ends when two sheets name each other, and gives each once", async () => {
  const files = { "OEBPS/a.css": "@import 'b.css';a{}", "OEBPS/b.css": "@import 'a.css';b{}" };
  expect(await stylesOf(link("a.css") + link("a.css"), files)).toEqual([" b{}", " a{}"]);
});

it("keeps a sheet for print to the printer", async () => {
  expect(await stylesOf('<style media="print">a{}</style>', {})).toEqual([
    "@media print {\na{}\n}",
  ]);
});

it("keeps to the printer what a sheet for print brings, also for a screen that it names itself", async () => {
  const files = {
    "OEBPS/a.css": '@import "b.css" (width>1em);',
    "OEBPS/b.css": '@import "c.css";',
    "OEBPS/c.css": "c{}",
  };
  expect(await stylesOf(link("a.css", ' media="print"'), files)).toContain(
    "@media print {\n@media (width>1em) {\nc{}\n}\n}",
  );
});

it("leaves out a sheet that is missing, outside the book, or offered instead of another", async () => {
  const other = '<link rel="alternate stylesheet" href="a.css"/><link rel="icon" href="a.css"/>';
  const links = link("no.css") + link("https://example.com/a.css") + other;
  expect(await stylesOf(links, { "OEBPS/a.css": "a{}" })).toEqual([]);
});

it("stops at a mass of styles that no book needs", async () => {
  const css = `a{b:"${"x".repeat(1_500_000)}"}`;
  const styles = await stylesOf(link("a.css") + link("b.css"), {
    "OEBPS/a.css": css,
    "OEBPS/b.css": css,
  });
  expect(styles).toHaveLength(1);
});
