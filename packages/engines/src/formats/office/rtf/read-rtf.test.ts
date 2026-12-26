import { describe, expect, it } from "vitest";
import { bodyOfRtf, encodeRtf, openOffice } from "../test/open-office.ts";

const { raw } = String;

describe("the letters of an RTF", () => {
  it.each([
    ["in the encoding of the document", raw`caf\'e9`, "<p>café</p>"],
    [
      "in that of a font",
      raw`{\fonttbl{\f1\fcharset204 Times;}}\f1 \'ec\'ee\'f0\'e5`,
      "<p>море</p>",
    ],
    ["of two bytes each", raw`{\fonttbl{\f1\fcharset128 Mincho;}}\f1 \'93\'8c`, "<p>東</p>"],
    [
      "in Unicode, without what stands in for them",
      raw`\u1084?\uc2\u1086\'3f\'3f\uc0\u1088\u1077`,
      "<p>море</p>",
    ],
    ["with a number below zero", raw`\u-10179?\u-8704?`, "<p>😀</p>"],
    ["that are words", raw`a\emdash b\~c\{d\}`, "<p>a—b\u00a0c{d}</p>"],
    ["of a font of signs, as dots", raw`{\fonttbl{\f1\fcharset2 Symbol;}}\f1 \'b7`, "<p>•</p>"],
  ])("are read %s", async (_, text, expected) => {
    expect(await bodyOfRtf(text)).toBe(expected);
  });
});

describe("the groups of an RTF", () => {
  it.each([
    ["end the looks that began in them", raw`a{\b b{\i c}}d`, "<p>a<b>b<i>c</i></b>d</p>"],
    ["go nowhere when nobody knows them", raw`a{\*\nobody x{\b y}}b`, "<p>ab</p>"],
    ["go nowhere at the edge of a page", raw`{\header x\par}{\footerf y\par}a`, "<p>a</p>"],
    ["are read once when they stand twice", raw`{\upr{x}{\*\ud{\u1084?}}}`, "<p>м</p>"],
    ["may be closed too often", "a}}b", "<p>ab</p>"],
    ["may stay open", raw`{{\b a`, "<p><b>a</b></p>"],
  ])("%s", async (_, text, expected) => {
    expect(await bodyOfRtf(text)).toBe(expected);
  });
});

describe("the blocks of an RTF", () => {
  it.each([
    ["paragraphs with a place", raw`\pard\qc a\par\pard b\par`, '<p class="center">a</p><p>b</p>'],
    [
      "a list by what stands in front of its lines",
      raw`{\listtext 1.\tab}\ilvl0 a\par{\listtext a.\tab}\ilvl1 b\par{\listtext 2.\tab}\ilvl0 c\par`,
      '<ol type="1"><li>a<ol type="a"><li>b</li></ol></li><li>c</li></ol>',
    ],
    ["a label that HTML does not write", raw`{\listtext \'a7 1\tab}a\par`, "<p>§ 1 a</p>"],
    [
      "a table",
      raw`\trowd\pard\intbl a\cell b\cell\row\trowd\intbl c\cell\cell\row\pard d\par`,
      "<table><tr><td><p>a</p></td><td><p>b</p></td></tr><tr><td><p>c</p></td><td></td></tr></table><p>d</p>",
    ],
    [
      "a box behind its paragraph",
      raw`a{\shp{\*\shpinst{\shptxt b\par}}{\shprslt x}}\par`,
      '<p>a</p><div class="text-box"><p>b</p></div>',
    ],
    [
      "no list of contents of Word",
      raw`{\stylesheet{\s5 toc 1;}}\pard\s5 One 3\par\pard a`,
      "<p>a</p>",
    ],
  ])("are %s", async (_, text, expected) => {
    expect(await bodyOfRtf(text)).toBe(expected);
  });

  it("have a note at the end of the chapter", async () => {
    const html = await bodyOfRtf(raw`a{\super\chftn}{\*\footnote{\super\chftn} b\par}\par`);
    expect(html).toMatch(/^<p>a<a class="note" [^>]+>1<\/a><\/p><div class="notes">.*<p> ?b<\/p>/);
  });
});

it("knows the language by its number", async () => {
  const book = await openOffice(encodeRtf(raw`{\rtf1\ansi\deflang1031 Ein Meer.}`));
  expect(book.language).toBe("de");
});
