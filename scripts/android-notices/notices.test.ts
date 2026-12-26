import { describe, expect, it } from "vitest";
import { addressOf, joinNotices, type NoticeFiles } from "./notices.ts";

/** Returns the two files of a made-up library with these notices. */
function writeFiles(notices: Readonly<Record<string, string>>): NoticeFiles {
  const places: Record<string, { start: number; length: number }> = {};
  let texts = Buffer.from("");
  for (const [name, text] of Object.entries(notices)) {
    places[name] = { start: texts.length, length: Buffer.byteLength(text) };
    texts = Buffer.concat([texts, Buffer.from(text)]);
  }
  return { texts, places: JSON.stringify(places) };
}

describe("the notices of Google's libraries", () => {
  it("come from the address of the library in Google's store", () => {
    expect(addressOf("com.google.pens:ink:1.2")).toBe(
      "https://dl.google.com/android/maven2/com/google/pens/ink/1.2/ink-1.2.aar",
    );
  });

  it("stand in one text, each once, under all names that share it", () => {
    const text = joinNotices(
      new Map([
        ["a:pen:1", writeFiles({ Ink: "© Ännie\n", Nib: "MIT" })],
        ["a:paper:2", writeFiles({ Sheet: "MIT" })],
      ]),
    );
    expect(text.split("\n")[0]).toBe("a:pen:1 a:paper:2");
    expect(text).toContain("Nib, Sheet\n");
    expect(text.match(/MIT/g)).toHaveLength(1);
    expect(text).toContain("© Ännie");
  });

  it("stop when a library names a text that it does not have", () => {
    const files = { texts: Buffer.from("MIT"), places: '{"Ink":{"start":9,"length":3}}' };
    expect(() => joinNotices(new Map([["a:pen:1", files]]))).toThrow(
      'a:pen:1 has no text for "Ink"',
    );
  });
});
