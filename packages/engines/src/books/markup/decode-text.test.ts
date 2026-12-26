import { describe, expect, it } from "vitest";
import { decodeText } from "./decode-text.ts";

/** Writes a text in UTF-16, with the mark that says in which order the two bytes stand. */
function writeUtf16(text: string, isLittleEndian: boolean): Uint8Array<ArrayBuffer> {
  const view = new DataView(new ArrayBuffer(2 + text.length * 2));
  [0xfe_ff, ...Array.from(text, (letter) => letter.charCodeAt(0))].forEach((code, index) => {
    view.setUint16(index * 2, code, isLittleEndian);
  });
  return new Uint8Array(view.buffer);
}

/** Writes a first line that names an encoding, and one word behind it in the given bytes. */
const writeNamed = (
  encoding: string,
  word: readonly number[],
  quote = '"',
): Uint8Array<ArrayBuffer> =>
  Uint8Array.from([
    ...new TextEncoder().encode(`<?xml version="1.0" encoding=${quote}${encoding}${quote}?>`),
    ...word,
  ]);

describe("decodeText", () => {
  it("reads UTF-8 when nothing else is said, and drops the mark in front", () => {
    const bytes = new TextEncoder().encode("\uFEFFморе");
    expect(decodeText(bytes)).toBe("море");
  });

  it.each([true, false])("reads UTF-16 by its mark (lower byte first: %s)", (isLittleEndian) => {
    expect(decodeText(writeUtf16("море", isLittleEndian))).toBe("море");
  });

  it.each(['"', "'"])("reads the encoding that the first line names in %s", (quote) => {
    const bytes = writeNamed("windows-1251", [0xec, 0xee, 0xf0, 0xe5], quote);
    expect(decodeText(bytes)).toMatch(/море$/);
  });

  it.each(["UTF-16", "no-such-encoding"])("reads UTF-8 when the first line says %s", (name) => {
    expect(decodeText(writeNamed(name, [...new TextEncoder().encode("море")]))).toMatch(/море$/);
  });

  it("writes � for bytes that are no character, and does not throw", () => {
    expect(decodeText(Uint8Array.of(0x61, 0xff, 0x62))).toBe("a\uFFFDb");
  });
});

it("ends every line with one character, as files from Windows and from old Macs do not", () => {
  expect(decodeText(new TextEncoder().encode("a\r\nb\rc\nd\0"))).toBe("a\nb\nc\nd\ufffd");
});
