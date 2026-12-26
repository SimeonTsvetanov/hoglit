import { describe, expect, it } from "vitest";
import { outlineOf } from "@app/engines/books/kit";
import { makeDocx } from "@app/samples";
import { bodyOfDocx, openOffice } from "../test/open-office.ts";

const run = (text: string, look = ""): string =>
  `<w:r><w:rPr>${look}</w:rPr><w:t xml:space="preserve">${text}</w:t></w:r>`;
const paragraph = (content: string, facts = ""): string =>
  `<w:p><w:pPr>${facts}</w:pPr>${content}</w:p>`;
const inList = (list: number, depth = 0): string =>
  `<w:numPr><w:ilvl w:val="${String(depth)}"/><w:numId w:val="${String(list)}"/></w:numPr>`;
const level = (depth: number, format: string, text: string, start = 1): string =>
  `<w:lvl w:ilvl="${String(depth)}"><w:start w:val="${String(start)}"/><w:numFmt w:val="${format}"/><w:lvlText w:val="${text}"/></w:lvl>`;

describe("a paragraph of a DOCX", () => {
  it.each([
    [
      "looks that are on, off, and on in a style",
      `${run("a", "<w:b/>")}${run("b", '<w:b w:val="0"/>')}${run("c", '<w:rStyle w:val="Loud"/>')}`,
      "<p><b>a</b>b<i>c</i></p>",
    ],
    ["a word that Word has cut into runs", `${run("la")}${run("mp")}`, "<p>lamp</p>"],
    [
      "what was put in, and not what was taken out",
      `<w:ins>${run("a")}</w:ins><w:del>${run("b")}</w:del>`,
      "<p>a</p>",
    ],
    ["hidden letters", `${run("a")}${run("b", "<w:vanish/>")}`, "<p>a</p>"],
    ["a break in the line", "<w:r><w:t>a</w:t><w:br/><w:t>b</w:t></w:r>", "<p>a<br>b</p>"],
    ["a form", `<w:sdt><w:sdtContent>${run("a")}</w:sdtContent></w:sdt>`, "<p>a</p>"],
    [
      "signs of Japanese without their small letters",
      `<w:r><w:ruby><w:rt>${run("とう")}</w:rt><w:rubyBase>${run("東")}</w:rubyBase></w:ruby></w:r>`,
      "<p>東</p>",
    ],
    [
      "a field: what it shows, and not its program",
      '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText>DATE</w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>' +
        `${run("today")}<w:r><w:fldChar w:fldCharType="end"/></w:r>`,
      "<p>today</p>",
    ],
  ])("keeps %s", async (_, content, expected) => {
    const styles =
      '<w:style w:type="character" w:styleId="Loud"><w:name w:val="Loud"/><w:rPr><w:i/></w:rPr></w:style>';
    expect(await bodyOfDocx({ body: paragraph(content), styles })).toBe(expected);
  });

  it.each([
    ["in the middle", '<w:jc w:val="center"/>', '<p class="center">a</p>'],
    ["on the right", '<w:jc w:val="end"/>', '<p class="right">a</p>'],
    ["on both sides", '<w:jc w:val="both"/>', "<p>a</p>"],
  ])("stands %s", async (_, facts, expected) => {
    expect(await bodyOfDocx({ body: paragraph(run("a"), facts) })).toBe(expected);
  });

  it("is a heading by its style, whatever the language of Word calls that", async () => {
    const styles =
      '<w:style w:type="paragraph" w:styleId="berschrift1"><w:name w:val="heading 1"/></w:style>' +
      '<w:style w:type="paragraph" w:styleId="Own"><w:basedOn w:val="berschrift1"/><w:name w:val="Meine"/></w:style>';
    const body = [
      paragraph(run("Eins"), '<w:pStyle w:val="berschrift1"/>'),
      paragraph(run("a")),
      paragraph(run("Zwei"), '<w:pStyle w:val="Own"/>'),
      paragraph(run("b")),
    ].join("");
    const { contents } = await outlineOf(await openOffice(makeDocx({ body, styles })));
    expect(contents.map(({ title }) => title)).toEqual(["Eins", "Zwei"]);
  });
});

describe("the lists of a DOCX", () => {
  const plan = `<w:abstractNum w:abstractNumId="7">${level(0, "decimal", "%1.")}${level(1, "lowerLetter", "%2)")}</w:abstractNum>`;
  const lists = '<w:num w:numId="1"><w:abstractNumId w:val="7"/></w:num>';
  const again =
    '<w:num w:numId="2"><w:abstractNumId w:val="7"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>';
  const numbering = plan + lists + again;

  it("count on over a paragraph between their lines", async () => {
    const body =
      paragraph(run("a"), inList(1)) +
      paragraph(run("b"), inList(1, 1)) +
      paragraph(run("c")) +
      paragraph(run("d"), inList(1));
    expect(await bodyOfDocx({ body, numbering })).toBe(
      '<ol type="1"><li>a<ol type="a"><li>b</li></ol></li></ol><p>c</p><ol type="1" start="2"><li>d</li></ol>',
    );
  });

  it("begin again where the document says so, and then go on for all with the same plan", async () => {
    const body = [1, 1, 2, 1].map((list) => paragraph(run("a"), inList(list))).join("");
    expect(await bodyOfDocx({ body, numbering })).toBe(
      '<ol type="1"><li>a</li><li>a</li></ol><ol type="1"><li>a</li><li>a</li></ol>',
    );
  });

  it("have their label in the text when HTML would write another one", async () => {
    const own = `<w:abstractNum w:abstractNumId="7">${level(0, "upperRoman", "Article %1")}${level(1, "decimal", "%1.%2")}</w:abstractNum>${lists}`;
    const body = paragraph(run("a"), inList(1)) + paragraph(run("b"), inList(1, 1));
    expect(await bodyOfDocx({ body, numbering: own })).toBe("<p>Article I a</p><p>I.1 b</p>");
  });
});

describe("a table of a DOCX", () => {
  it("keeps the cells that reach over others", async () => {
    const cell = (text: string, facts = ""): string =>
      `<w:tc><w:tcPr>${facts}</w:tcPr>${paragraph(run(text))}</w:tc>`;
    const body = `<w:tbl><w:tr>${cell("a", '<w:vMerge w:val="restart"/>')}${cell("b", '<w:gridSpan w:val="2"/>')}</w:tr>
      <w:tr>${cell("", "<w:vMerge/>")}${cell("c")}${cell("d")}</w:tr></w:tbl>`;
    expect(await bodyOfDocx({ body })).toBe(
      '<table><tr><td rowspan="2"><p>a</p></td><td colspan="2"><p>b</p></td></tr><tr><td><p>c</p></td><td><p>d</p></td></tr></table>',
    );
  });
});

describe("a note of a DOCX", () => {
  it("stands at the end of its chapter, and is counted from 1", async () => {
    const body = paragraph(`${run("a")}<w:r><w:footnoteReference w:id="5"/></w:r>`);
    const footnotes = `<w:footnote w:id="0"><w:p/></w:footnote><w:footnote w:id="5">${paragraph(run("b"))}</w:footnote>`;
    const html = await bodyOfDocx({ body, footnotes });
    expect(html).toMatch(/^<p>a<a class="note" data-link="[^"]+">1<\/a><\/p><div class="notes">/);
    expect(html).toContain('<p class="note-title">1</p><p>b</p>');
  });
});
