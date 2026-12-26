import { expect, it } from "vitest";
import { charactersOf, firstNameInZip } from "./beginning.ts";

const nameLength = (name: string): string => String.fromCharCode(name.length, 0);
/** The beginning of a ZIP with these files, each with two bytes behind its name. */
const zipOf = (...names: readonly string[]): string =>
  names.map((name) => `PK\x03\x04${"\0".repeat(22)}${nameLength(name)}\x02\0${name}xx`).join("");

it("makes a character of each byte, also of those that are no letter", () => {
  expect(charactersOf(Uint8Array.of(0, 65, 255))).toBe("\0A\xff");
});

it.each([
  ["the first file", ["a.fb2", "b.jpg"], "a.fb2"],
  ["the first one behind the folders", ["a/", "a/b/", "a/b/c.jpg"], "a/b/c.jpg"],
  ["nothing, when there are only folders", ["a/"], ""],
  ["nothing for what is no ZIP", [], ""],
])("names %s", (_, names, expected) => {
  expect(firstNameInZip(zipOf(...names))).toBe(expected);
});
