// What a reader sees of the text of a dictionary, however it is written.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Line } from "./lines.ts";
import { readMeaning } from "./read-meaning.ts";

const encode = (text: string): Uint8Array<ArrayBuffer> => new TextEncoder().encode(text);
const MARKS = { plain: "", strong: "*", quiet: "_" } as const;

/** Writes the lines with "*" around what is strong, and "_" around what is quiet. */
const show = (lines: readonly Line[]): readonly string[] =>
  lines.map((line) => line.map(({ text, tone }) => MARKS[tone] + text + MARKS[tone]).join(""));
const read = (text: string, types: string): readonly string[] =>
  show(readMeaning(encode(text), types));

describe("the text of a word", () => {
  it("is a line for each point of a list in HTML, with its number", () => {
    const html =
      "<b>noun</b><ol><li>a sea <i>the deep</i></li><li>salt\nwater</li></ol><ul><li>one</ul>";
    expect(read(html, "h")).toEqual(["*noun*", "1. a sea _the deep_", "2. salt water", "• one"]);
  });

  it("keeps the lines of XDXF", () => {
    expect(read("<k>sea</k>\n<tr>siː</tr>\nмо&#1088;е &amp; вода", "x")).toEqual([
      "*sea*",
      "_siː_",
      "море & вода",
    ]);
  });

  it("shows no script and no style, and leaves a sign that is no tag", () => {
    expect(read("<script>alert(1)</script><style>p{}</style>a < b<!-- no -->", "h")).toEqual([
      "a < b",
    ]);
  });

  it("can have several pieces, the last one without an end", () => {
    expect(read("siː\0the salt water", "tm")).toEqual(["_[siː]_", "the salt water"]);
  });

  it("can name each piece itself, and leaves out the sounds", () => {
    const sound = String.fromCharCode(0, 0, 0, 3);
    expect(read(`tsiː\0W${sound}abcmthe salt water\0`, "")).toEqual(["_[siː]_", "the salt water"]);
  });

  it("never stops the app, whatever stands in it", () => {
    void fc.assert(
      fc.property(
        fc.uint8Array(),
        fc.constantFrom("", "m", "h", "x", "tm", "Wh"),
        (bytes, types) => {
          const lines = readMeaning(new Uint8Array(bytes), types);
          expect(lines.every((line) => line.length > 0)).toBe(true);
        },
      ),
    );
  });
});
