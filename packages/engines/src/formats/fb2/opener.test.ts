import { describe, expect, it } from "vitest";
import type { BookFile, Bytes } from "@app/core/contracts";
import { OPENER_KIT, type OpenerBench, valueOf } from "@app/core/contracts/kit";
import { bodyOf, chapterOf, fileOf, makeNoise, outlineOf } from "@app/engines/books/kit";
import { makeFb2, makeMp3, packZip, readBook, readText } from "@app/samples";
import { engineFb2 } from "./module.ts";
import { fb2Opener } from "./opener.ts";

const { opens } = engineFb2;
if (opens === undefined) throw new Error("The manifest names no opener.");
const knows = await opens.knows();

const encode = (text: string): Bytes => new TextEncoder().encode(text);

/** The beginning of a PNG, which is all that anybody looks at here. */
const PNG = {
  bytes: Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3),
  mediaType: "image/png",
};

const WHOLE = makeFb2({
  info: `<author><first-name>Mira</first-name><last-name>Hill</last-name></author>
    <book-title>The sea</book-title><annotation><p>About a sea.</p></annotation>
    <coverpage><image l:href="#cover.png"/></coverpage><lang>en</lang>`,
  bodies: `<body><title><p>The sea</p></title>
    <section id="one"><title><p>One</p></title><p>Once<a l:href="#n1" type="note">[1]</a> a sea.</p></section>
    <section><title><p>Two</p></title><image l:href="#map.png"/><p>And <a l:href="#one">again</a>.</p></section></body>
    <body name="notes"><title><p>Notes</p></title><section id="n1"><title><p>1</p></title><p>Or twice.</p></section></body>`,
  pictures: { "cover.png": PNG, "map.png": PNG },
});

const bench = (sound: Bytes): OpenerBench => ({
  opens,
  sound: fileOf(sound),
  large: fileOf(
    encode(makeFb2({ pictures: { sea: { ...PNG, bytes: makeNoise(3 * 1024 * 1024) } } })),
  ),
  damaged: fileOf(encode(WHOLE.slice(0, WHOLE.indexOf("<body")))),
  foreign: [
    fileOf(readBook("alice")),
    fileOf(makeMp3({ seconds: 1 })),
    fileOf(packZip(new Map([["001.jpg", encode("waves")]]))),
    fileOf(encode(readText("alice-1"))),
    fileOf(encode("<!doctype html><p>About &lt;FictionBook&gt;</p>")),
  ],
});

describe.each([
  ["an FB2", encode(WHOLE)],
  ["an FB2 in a ZIP", packZip(new Map([["sea.fb2", encode(WHOLE)]]))],
])("%s", (_, file) => {
  it.each(OPENER_KIT)("$promise", ({ run }) => run(bench(file)));

  it("says of itself what stands in its description", async () => {
    const book = valueOf(await fb2Opener.open(fileOf(file)), "the book");
    expect(book).toMatchObject({
      format: "fb2",
      title: "The sea",
      authors: ["Mira Hill"],
      language: "en",
      cover: "cover",
      chapterCount: 5,
    });
  });
});

describe("the encoding", () => {
  const textOfFirst = async (bytes: Bytes): Promise<string> =>
    bodyOf(await chapterOf(valueOf(await fb2Opener.open(fileOf(bytes)), "the book")));
  const TEXT = makeFb2({ bodies: "<body><section><p>море</p></section></body>" });

  it("can be Windows-1251, as in many old files", async () => {
    const letters = new Map([
      ["м", 0xec],
      ["о", 0xee],
      ["р", 0xf0],
      ["е", 0xe5],
    ]);
    const named = TEXT.replace("utf-8", "windows-1251");
    const bytes = Uint8Array.from(named, (one) => letters.get(one) ?? one.charCodeAt(0));
    expect(await textOfFirst(bytes)).toContain("<p>море</p>");
  });

  it.each([true, false])("can be UTF-16 (lower byte first: %s)", async (isLittleEndian) => {
    const named = `\uFEFF${TEXT.replace("utf-8", "utf-16")}`;
    const view = new DataView(new ArrayBuffer(named.length * 2));
    Array.from(named, (one, index) => {
      view.setUint16(index * 2, one.charCodeAt(0), isLittleEndian);
    });
    const bytes = new Uint8Array(view.buffer);
    expect(knows(bytes)).toBe(true);
    expect(await textOfFirst(bytes)).toContain("<p>море</p>");
  });
});

describe("a file that is not whole", () => {
  it("opens as far as it goes, when it ends in the middle of the text", async () => {
    const cut = encode(WHOLE.slice(0, WHOLE.indexOf("And ")));
    const book = valueOf(await fb2Opener.open(fileOf(cut)), "the first half");
    expect((await outlineOf(book)).contents.map(({ title }) => title)).toEqual(["One", "Two"]);
  });

  it("is damaged when the ZIP holds no FB2 that can be read", async () => {
    const zip = packZip(new Map([["sea.txt", encode("waves")]]));
    expect(await fb2Opener.open(fileOf(zip))).toMatchObject({
      ok: false,
      error: { code: "READER_FILE_DAMAGED" },
    });
  });

  it("is too large before anything is read", async () => {
    const file: BookFile = {
      size: 301 * 1024 * 1024,
      read: () => Promise.reject(new Error("read")),
    };
    expect(await fb2Opener.open(file)).toMatchObject({
      ok: false,
      error: { code: "READER_FILE_TOO_LARGE" },
    });
  });
});
