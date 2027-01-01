import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Bytes } from "@app/core/contracts";
import { OPENER_KIT, type OpenerBench, valueOf } from "@app/core/contracts/kit";
import { fileOf, makeNoise, outlineOf } from "@app/engines/books/kit";
import {
  makeDoc,
  makeDocx,
  makeFb2,
  makeMp3,
  makeOdt,
  makePage,
  packCompound,
  packZip,
  readBook,
} from "@app/samples";
import { RTF_BYTES } from "./limits.ts";
import { engineOffice } from "./module.ts";
import { officeOpener } from "./opener.ts";
import { encodeRtf, openOffice } from "./test/open-office.ts";

const { opens } = engineOffice;
if (opens === undefined) throw new Error("The manifest names no opener.");
const knows = await opens.knows();

const encode = (text: string): Bytes => new TextEncoder().encode(text);
const PAGE = makePage({ width: 20, height: 30, colours: [[40, 110, 200]] });
const hexOf = (bytes: Bytes): string =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

const run = (text: string): string => `<w:r><w:t xml:space="preserve">${text}</w:t></w:r>`;
const DRAWING = '<w:r><w:drawing><a:blip r:embed="a.png"/></w:drawing></w:r>';
const docx = (picture: Bytes): Bytes =>
  makeDocx({
    body: `<w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr>${run("The sea")}</w:p>
      <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:bookmarkStart w:name="one"/>${run("One")}</w:p>
      <w:p>${run("Once a sea.")}${DRAWING}<w:r><w:footnoteReference w:id="2"/></w:r></w:p>
      <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr>${run("Two")}</w:p>
      <w:p>${run("And ")}<w:hyperlink w:anchor="one">${run("again")}</w:hyperlink>.</w:p>`,
    footnotes: `<w:footnote w:id="2"><w:p>${run("Or twice.")}</w:p></w:footnote>`,
    media: { "a.png": picture },
  });

const odt = (picture: Bytes): Bytes =>
  makeOdt({
    text: `<text:p text:style-name="Title">The sea</text:p>
      <text:h text:outline-level="1"><text:bookmark text:name="one"/>One</text:h>
      <text:p>Once a sea.<draw:frame><draw:image xlink:href="Pictures/a.png"/></draw:frame><text:note><text:note-citation>1</text:note-citation>
      <text:note-body><text:p>Or twice.</text:p></text:note-body></text:note></text:p>
      <text:h text:outline-level="1">Two</text:h><text:p>And <text:a xlink:href="#one">again</text:a>.</text:p>`,
    styles:
      '<style:default-style style:family="paragraph"><style:text-properties fo:language="en"/></style:default-style>',
    pictures: { "a.png": picture },
  });

const rtf = (picture: Bytes): Bytes =>
  encodeRtf(
    String.raw`{\rtf1\ansi\deflang1033{\stylesheet{\s0 Normal;}{\s1 heading 1;}{\s2 Title;}}{\info{\title The sea}{\author Mira Hill}}
\pard\s2 The sea\par\pard\s1 {\*\bkmkstart one}One{\*\bkmkend one}\par
\pard Once a sea.{\pict\pngblip ${hexOf(picture)}}{\super\chftn}{\footnote\pard Or twice.\par}\par
\pard\s1 Two\par\pard And {\field{\*\fldinst HYPERLINK \\l "one"}{\fldrslt again}}.\par}`,
  );

const doc = (picture: Bytes): Bytes =>
  makeDoc({
    lines: [
      { style: 3, pieces: ["The sea"] },
      { style: 1, pieces: [{ place: "one" }, "One"] },
      { pieces: ["Once a sea.", { picture }, { note: [{ pieces: ["\x02 Or twice."] }] }] },
      { style: 1, pieces: ["Two"] },
      { pieces: ['And \x13 HYPERLINK \\l "one" \x14again\x15.'] },
    ],
  });

const LARGE_PAGE = Uint8Array.from([...PAGE, ...makeNoise(1024 * 1024)]);
const READ_WHOLE: OpenerBench["large"] = {
  isReadWholeBecause: "a picture stands in the middle of the text, and nothing says where it ends",
  tooLarge: { ...fileOf(rtf(PAGE)), size: RTF_BYTES + 1 },
};

const FOREIGN = [
  readBook("alice"),
  makeMp3({ seconds: 1 }),
  encode(makeFb2({})),
  encode("The words of {\\rtf1 in a text."),
  packZip(new Map([["001.png", PAGE]])),
  packZip(
    new Map([
      ["[Content_Types].xml", encode("<Types/>")],
      ["_rels/.rels", encode("<Relationships/>")],
      ["xl/workbook.xml", encode("<workbook/>")],
    ]),
  ),
].map((bytes) => fileOf(Uint8Array.from(bytes)));

describe.each([
  ["docx", docx],
  ["odt", odt],
  ["rtf", rtf],
  ["doc", doc],
] as const)("a document as %s", (format, make) => {
  const bench: OpenerBench = {
    opens,
    sound: fileOf(make(PAGE)),
    large: format === "rtf" ? READ_WHOLE : fileOf(make(LARGE_PAGE)),
    damaged: fileOf(make(PAGE).slice(0, format === "rtf" ? 90 : 400)),
    foreign: FOREIGN,
  };
  it.each(OPENER_KIT)("$promise", ({ run: check }) => check(bench));

  it("has its title, its author, its language and its chapters", async () => {
    const book = await openOffice(make(PAGE));
    expect(book).toMatchObject({
      format,
      title: "The sea",
      authors: ["Mira Hill"],
      chapterCount: 2,
    });
    expect(book.language).toMatch(/^en/);
    const { contents } = await outlineOf(book);
    expect(contents.map(({ title }) => title)).toEqual(["One", "Two"]);
  });

  it("never throws, whatever is wrong in it", async () => {
    const sound = make(PAGE);
    await fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.nat(sound.length - 1), fc.nat(255)), { minLength: 1, maxLength: 12 }),
        async (changes) => {
          const wrong = Uint8Array.from(sound);
          for (const [at, byte] of changes) wrong[at] = byte;
          const opened = await officeOpener.open(fileOf(wrong));
          if (!opened.ok) return;
          await opened.value.countOutline();
          for (let at = 0; at < opened.value.chapterCount; at += 1) {
            await opened.value.loadChapter(at);
          }
        },
      ),
      { numRuns: 150 },
    );
  });
});

describe("a document", () => {
  it("without a text is refused", async () => {
    const empty = [
      makeDocx({ body: "<w:p/>" }),
      makeOdt({ text: "<text:p/>" }),
      encodeRtf("{\\rtf1 }"),
    ];
    for (const bytes of empty) {
      const opened = await officeOpener.open(fileOf(bytes));
      expect(opened).toMatchObject({ ok: false, error: { code: "READER_FILE_DAMAGED" } });
    }
  });

  it("with a password says so", async () => {
    const locked = makeOdt({
      list: '<manifest:file-entry manifest:full-path="content.xml"><manifest:encryption-data/></manifest:file-entry>',
    });
    const opened = await officeOpener.open(fileOf(locked));
    expect(opened).toMatchObject({ ok: false, error: { code: "READER_FILE_PASSWORD" } });
  });

  it.each([
    ["with a password", makeDoc({ flags: 0x100 }), "READER_FILE_PASSWORD"],
    [
      "new, and wrapped with a password",
      packCompound({ EncryptedPackage: encode("?") }),
      "READER_FILE_PASSWORD",
    ],
    ["of Word 95", makeDoc({ version: 0x65 }), "FORMAT_OLD_OFFICE"],
    ["of Excel", packCompound({ Workbook: encode("?") }), "FORMAT_OLD_OFFICE"],
    ["without a letter", makeDoc({ lines: [{ pieces: [] }] }), "READER_FILE_DAMAGED"],
  ])("in an old box says why it does not open: %s", async (_, bytes, code) => {
    const opened = await officeOpener.open(fileOf(bytes));
    expect(opened).toMatchObject({ ok: false, error: { code } });
  });

  it("without headings gets them where a line reads like one", async () => {
    const line = (text: string): string => `<text:p>${text}</text:p>`;
    const text = ["Глава първа", "Имаше едно море.", "Глава втора", "И лодка."].map(line).join("");
    const book = await openOffice(makeOdt({ text }));
    const { contents } = await outlineOf(book);
    expect(contents.map(({ title }) => title)).toEqual(["Глава първа", "Глава втора"]);
    // An office program writes the language to which it was set. The letters say another one.
    expect(book.language).toBe("bg");
  });

  it.each([
    ["Word", [["[Content_Types].xml", "<Types/>"]]],
    ["LibreOffice Calc", [["mimetype", "application/vnd.oasis.opendocument.spreadsheet"]]],
  ] as const)("is known by its first bytes: %s", (name, files) => {
    const bytes = packZip(new Map(files.map(([path, text]) => [path, encode(text)])));
    expect(knows(bytes.slice(0, 4096))).toBe(name === "Word");
  });

  it("gives a picture that its file does not hold as a failure", async () => {
    const book = await openOffice(docx(encode("no picture at all")));
    const chapter = valueOf(await book.loadChapter(0), "the chapter");
    const [name] = /(?<=data-picture=")[^"]+/.exec(chapter.html) ?? [];
    const picture = name === undefined ? undefined : await book.loadPicture(name);
    expect(picture?.ok ?? false).toBe(false);
  });
});
