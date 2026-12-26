import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { BookFile, Bytes } from "@app/core/contracts";
import { OPENER_KIT, type OpenerBench } from "@app/core/contracts/kit";
import { countCharacters } from "@app/core/text";
import { bodyOf, chapterOf, fileOf, outlineOf, textOfBody } from "@app/engines/books/kit";
import { makeDocx, makeFb2, makeMp3, makeOdt, packZip, readBook, readText } from "@app/samples";
import { enginePlain } from "./module.ts";
import { plainOpener } from "./opener.ts";
import { encode, openPlain } from "./test/open-plain.ts";

const { opens } = enginePlain;
if (opens === undefined) throw new Error("The manifest names no opener.");
const knows = await opens.knows();

const TOO_LARGE: BookFile = {
  size: 17 * 1024 * 1024,
  read: (from, to) => Promise.resolve({ ok: true, value: new Uint8Array(to - from).fill(0x61) }),
};
const zipOf = (name: string, text: string): Bytes => packZip(new Map([[name, encode(text)]]));

const bench = (sound: Bytes): OpenerBench => ({
  opens,
  sound: fileOf(sound),
  large: { isReadWholeBecause: "nothing in a text says where a chapter is", tooLarge: TOO_LARGE },
  damaged: fileOf(zipOf("sea.txt", "Once there was a sea.").slice(0, 60)),
  foreign: [
    fileOf(readBook("alice")),
    fileOf(encode(makeFb2())),
    fileOf(makeMp3({ seconds: 1 })),
    fileOf(packZip(new Map([["001.jpg", encode("waves")]]))),
    fileOf(encode("%PDF-1.7\n")),
    fileOf(encode("{\\rtf1 sea}")),
    fileOf(makeDocx()),
    fileOf(makeOdt()),
    fileOf(encode('<?xml version="1.0"?><package/>')),
    fileOf(encode("\0\x01\x02 sea")),
    fileOf(encode(" \n\n")),
  ],
});

describe.each([
  ["a plain text", encode(readText("alice-1"))],
  ["a plain text in a ZIP", zipOf("alice.txt", readText("alice-1"))],
  ["Markdown", encode('# Sea\n\nSee [there](#b).\n\n<p id="b">Waves.</p>\n')],
  [
    "a page",
    encode('<!doctype html><title>Sea</title><h1>Sea</h1><p><a href="#b">Go</a><p id="b">On'),
  ],
  ["SFB", encode("|\tMira Hill\n|\tThe sea\n\n>\tOne\n\tWaves*.\n\t[* Of water.]\n")],
])("%s", (_, file) => {
  it.each(OPENER_KIT)("$promise", ({ run }) => run(bench(file)));
});

describe("the encoding", () => {
  const TEXT = "Едно време имало едно море, и никой не го бил виждал.";

  it("can be Windows-1251, which nothing in the file says", async () => {
    // The capitals begin at 0xC0, and the other letters follow in the order of the alphabet.
    const bytes = Uint8Array.from(TEXT, (one) => {
      const code = one.charCodeAt(0);
      return code < 0x80 ? code : code - 0x410 + 0xc0;
    });
    expect(knows(bytes)).toBe(true);
    expect(bodyOf(await chapterOf(await openPlain(bytes)))).toBe(`<p>${TEXT}</p>`);
  });

  it("can be that of Latin letters with accents", async () => {
    const bytes = Uint8Array.from("Ein schöner Tag am Meer", (one) => one.charCodeAt(0));
    expect(bodyOf(await chapterOf(await openPlain(bytes)))).toBe("<p>Ein schöner Tag am Meer</p>");
  });

  it("can be UTF-16", async () => {
    const text = `\uFEFF${TEXT}`;
    const bytes = new Uint8Array(Uint16Array.from(text, (one) => one.charCodeAt(0)).buffer);
    expect(knows(bytes)).toBe(true);
    expect(bodyOf(await chapterOf(await openPlain(bytes)))).toBe(`<p>${TEXT}</p>`);
  });

  it("is the one that a page names", async () => {
    const page = '<html><head><meta charset="iso-8859-2"></head><body><p>\xb3</p></body></html>';
    const bytes = Uint8Array.from(page, (one) => one.charCodeAt(0));
    expect(bodyOf(await chapterOf(await openPlain(bytes)))).toBe("<p>ł</p>");
  });
});

it("counts the text that it writes, and never throws, whatever a text holds", async () => {
  const pieces = [
    "\n",
    "\n\n",
    "\t",
    "море",
    "Sea ",
    "# ",
    ">\t",
    ">>\tOne\n",
    "|\tMira\n",
    "P>\n",
    "P$\n",
    "E>\n",
  ];
  const more = [
    "*",
    "[* a]\n",
    "__",
    "_a_",
    "```\n",
    "- ",
    "| a | b |\n|---|---|\n",
    "<p>",
    "</div>",
    "<h2>",
    "&amp;",
    "Chapter 1\n\n",
  ];
  const texts = fc.array(fc.constantFrom(...pieces, ...more), { maxLength: 40 });
  // Replay a failure with fc.assert(property, { seed, path, endOnFailure: true }) from its message.
  await fc.assert(
    fc.property(texts, async (some) => {
      const opened = await plainOpener.open(fileOf(encode(some.join(""))));
      if (!opened.ok) return;
      const { chapters } = await outlineOf(opened.value);
      for (const [chapter, { characters }] of chapters.entries()) {
        const written = textOfBody(bodyOf(await chapterOf(opened.value, chapter)));
        expect(countCharacters(written)).toBe(characters);
      }
    }),
    { numRuns: 500 },
  );
});
