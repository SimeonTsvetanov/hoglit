// Which files have a name although no engine knows them. The beginnings are made up after the descriptions of the formats.
import type { Failure } from "@app/core/contracts";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { refuseUnknown } from "./formats.ts";
import { giveText } from "./test/made-up-tales.ts";

/** Makes a file of bytes, each written as the character with its number. */
function giveBytes(text: string) {
  const bytes = Uint8Array.from(text, (character) => character.charCodeAt(0));
  const read = (from: number, to: number) =>
    Promise.resolve({ ok: true, value: bytes.slice(from, to) } as const);
  return { size: bytes.length, read };
}

async function refusalOf(text: string): Promise<Failure> {
  const refused = await refuseUnknown(giveBytes(text));
  if (refused.ok) throw new Error("It never answers with a file.");
  return refused.error;
}

const short = (number: number): string => String.fromCharCode(number % 256, number >> 8);

/** The beginning of a ZIP with these files, none of which has a byte. */
const zipOf = (...names: readonly string[]): string =>
  names
    .map((name) => `PK\x03\x04${"\0".repeat(22)}${short(name.length)}${short(2)}${name}xx`)
    .join("");

/** The beginning of a tar whose first file is this one. */
const tarOf = (name: string): string => `${name.padEnd(257, "\0")}ustar\0`;

describe("a format of a later wave", () => {
  it.each([
    ["PDF", "%PDF-1.7\n"],
    ["PDF", "A line of the printer\n%PDF-1.4\n"],
    ["MOBI/AZW3", `${"\0".repeat(60)}BOOKMOBI`],
    ["FB2", '<?xml version="1.0" encoding="utf-8"?>\n<FictionBook xmlns="…">'],
    ["FB2", zipOf("Alice.fb2")],
    ["DOCX", zipOf("[Content_Types].xml", "_rels/.rels", "word/document.xml")],
    ["ODT", `${zipOf("").slice(0, 26)}\x08\0\0\0mimetypeapplication/vnd.oasis.opendocument.text`],
    ["RTF", "{\\rtf1\\ansi"],
    ["HTML", "\xef\xbb\xbf\n<!DOCTYPE html>"],
    ["HTML", '<?xml version="1.0"?>\n<!DOCTYPE html PUBLIC "…">'],
    ["HTML", "<html lang=bg>"],
    ["CBZ", zipOf("page 01.JPG")],
    ["CBZ", zipOf("chapter 1/", "chapter 1/001.webp")],
    ["CBZ", zipOf("ComicInfo.xml", "001.jpg")],
    ["CBR (RAR)", "Rar!\x1a\x07\x01\0"],
    ["CB7 (7z)", "7z\xbc\xaf\x27\x1c\0\x04"],
    ["CBT", tarOf("001.png")],
    ["CBT", tarOf("ComicInfo.xml")],
    ["MP3", "ID3\x04\0"],
    ["MP3", "\xff\xfb\x90\x64"],
    ["M4A/M4B", "\0\0\0\x20ftypM4B "],
    ["Ogg", "OggS\0\x02"],
    ["FLAC", "fLaC\0\0\0\x22"],
    ["WAV", "RIFF\x24\x08\0\0WAVEfmt "],
  ])("%s has its own sentence, and is not called damaged or unknown: %j", async (format, text) => {
    expect(await refusalOf(text)).toEqual({ code: "FORMAT_LATER", values: { format } });
  });
});

describe("a format that the app does not take", () => {
  it.each([
    ["DjVu", "AT&TFORM\0\0\x1a\x2bDJVM"],
    ["KFX", "CONT\x02\0"],
    ["KFX", "\xeaDRMION\xee"],
    ["LIT", "ITOLITLS\x01\0"],
    ["CHM", "ITSF\x03\0"],
    ["PDB", `${"\0".repeat(60)}TEXtREAd`],
    ["Audible", "\0\0\0\x24ftypaax "],
    ["Audible", "\0\x01\x02\x03\x57\x90\x75\x36"],
    ["WMA", "\x30\x26\xb2\x75\x8e\x66\xcf\x11\xa6\xd9"],
    ["AMR", "#!AMR\n"],
  ])("%s is named: %j", async (format, text) => {
    expect(await refusalOf(text)).toEqual({ code: "FORMAT_NOT_TAKEN", values: { format } });
  });
});

describe("a file that nothing tells from others", () => {
  it.each([
    ["a letter", "Dear reader"],
    ["a list of contents, which begins like a KFX", "CONTENTS\nChapter 1"],
    ["a ZIP with other files", zipOf("notes.txt")],
    ["a ZIP that ends in a folder", zipOf("folder/")],
    ["a ZIP with a folder that ends like that of a DOCX", zipOf("password/notes.txt")],
    ["a ZIP that begins with other data than a comic", zipOf("NoComicInfo.xml")],
    ["a tar with other files", tarOf("notes.txt")],
  ])("is unknown: %s", async (_, text) => {
    expect(await refusalOf(text)).toEqual({ code: "FORMAT_UNKNOWN" });
  });

  it("never throws, whatever is in it", async () => {
    const marks = fc.constantFrom("", "PK\x03\x04", "PK", "ID3", "ustar", "ftyp", "RIFF", "<?xml ");
    const bytes = fc.uint8Array({ maxLength: 400 }).map((all) => String.fromCharCode(...all));
    await fc.assert(
      fc.property(marks, bytes, async (mark, rest) => {
        expect((await refusalOf(mark + rest)).code).toMatch(/^FORMAT_/);
      }),
    );
  });
});

it("hands on why the file cannot be read", async () => {
  const lost = { ok: false, error: { code: "FILE_NOT_READ" } } as const;
  const file = { ...giveText("a", "a"), read: () => Promise.resolve(lost) };
  expect(await refuseUnknown(file)).toEqual(lost);
});
