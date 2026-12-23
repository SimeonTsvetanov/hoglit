import { describe, expect, it } from "vitest";
import { applyChanges, parseChanges } from "./changes.ts";

/** Returns a CHANGES.md with one change of the file a.js. */
const documentWith = (...lines: readonly string[]): string =>
  ["# Our changes", "", "## a.js", "### louder", "It was not heard.", ...lines].join("\n");

const diff = (...lines: readonly string[]): string => ["```diff", ...lines, "```"].join("\n");

describe("parseChanges", () => {
  it("returns every place in the order of the document, with its file and its name", () => {
    const text = [
      documentWith(diff(" one", "-two", "+TWO", " three"), "And there:", diff(" four", "+five")),
      "### softer\nIt was too loud.",
      diff("-six", "+"),
      "## b.js\n### other\nIt was wrong.",
      diff("-seven", "+eight"),
    ].join("\n\n");

    expect(parseChanges(text)).toEqual([
      {
        file: "a.js",
        change: "louder",
        before: ["one", "two", "three"],
        after: ["one", "TWO", "three"],
      },
      { file: "a.js", change: "louder", before: ["four"], after: ["four", "five"] },
      { file: "a.js", change: "softer", before: ["six"], after: [""] },
      { file: "b.js", change: "other", before: ["seven"], after: ["eight"] },
    ]);
  });

  it("takes an empty line for one that stays, because editors take away the space in front", () => {
    expect(parseChanges(documentWith(diff(" one", "", "-two")))).toMatchObject([
      { before: ["one", "", "two"], after: ["one", ""] },
    ]);
  });

  it("reads a document with the line breaks of Windows as the same one", () => {
    const text = documentWith(diff("-one", "+two"));

    expect(parseChanges(text.replaceAll("\n", "\r\n"))).toEqual(parseChanges(text));
  });

  it("finds none in a document without any", () => {
    expect(parseChanges("# Our changes\n\nNone.\n")).toEqual([]);
  });

  it.each([
    {
      name: "a diff under no file",
      text: `### louder\n${diff("-a")}`,
      problem: 'a heading "## <file>"',
    },
    {
      name: "a diff under no change",
      text: `## a.js\n${diff("-a")}`,
      problem: '"### <name>" above',
    },
    {
      name: "a diff under the next file, before its first change",
      text: `${documentWith(diff("-a"))}\n## b.js\n${diff("-b")}`,
      problem: '"### <name>" above',
    },
    { name: "a change without a diff", text: documentWith(), problem: "louder has no block" },
    {
      name: "a name that stands there twice",
      text: `${documentWith(diff("-a"))}\n### louder\n${diff("-b")}`,
      problem: "louder stands there twice",
    },
    {
      name: "a line without a sign",
      text: documentWith(diff(" a", "b")),
      problem: "in front: b",
    },
    {
      name: "a place that names no line",
      text: documentWith(diff("+a")),
      problem: "names no line with a text that is there already",
    },
  ])("refuses $name", ({ text, problem }) => {
    expect(() => parseChanges(text)).toThrow(problem);
  });

  it.each([
    { name: "a space after its first line", block: "```diff \n-b\n```", line: "```diff " },
    { name: "a space after its last line", block: "```diff\n-b\n``` ", line: "```diff" },
    { name: "a space before its language", block: "``` diff\n-b\n```", line: "``` diff" },
    { name: "no language", block: "```\n-b\n```", line: "```" },
    { name: "a space in front", block: " ```diff\n-b\n ```", line: " ```diff" },
    { name: "the other kind of fence", block: "~~~diff\n-b\n~~~", line: "~~~diff" },
    { name: "no end", block: "```diff\n-b", line: "```diff" },
  ])("passes over no block beside a good one: $name", ({ block, line }) => {
    expect(() => parseChanges(documentWith(diff("-a"), block))).toThrow(
      `the line "${line}" begins or ends no diff that can be read`,
    );
  });
});

describe("applyChanges", () => {
  const change = { file: "a.js", change: "louder" };

  it("makes the changes one after the other, so that one may rest on an earlier one", () => {
    const places = [
      { ...change, before: ["two"], after: ["2"] },
      { ...change, before: ["2", "three"], after: ["2", "3"] },
    ];

    expect(applyChanges("one\ntwo\nthree\n", places)).toBe("one\n2\n3\n");
  });

  it("puts signs in as they are that mean something in a pattern", () => {
    expect(applyChanges("a.b", [{ ...change, before: ["a.b"], after: ["$& $1 $$"] }])).toBe(
      "$& $1 $$",
    );
  });

  it.each([
    { name: "takes lines away", before: ["b"], after: [], changed: "a\nc\n" },
    { name: "takes the first lines away", before: ["a", "b"], after: [], changed: "c\n" },
    { name: "takes the last line away", before: ["c"], after: [], changed: "a\nb\n" },
    {
      name: "leaves an empty line in their place",
      before: ["b"],
      after: [""],
      changed: "a\n\nc\n",
    },
  ])("$name, and no line more or less", ({ before, after, changed }) => {
    expect(applyChanges("a\nb\nc\n", [{ ...change, before, after }])).toBe(changed);
  });

  it.each([
    { name: "are gone", text: "one", problem: "are not in the file. Compare them:\ntwo" },
    { name: "are only part of a line", text: "two!", problem: "are not in the file" },
    { name: "stand there twice", text: "two\none\ntwo", problem: "in the file more than once" },
    {
      name: "stand there twice in a row",
      text: "two\ntwo",
      problem: "in the file more than once",
    },
  ])("refuses a place whose lines $name, and names the change", ({ text, problem }) => {
    const apply = (): string => applyChanges(text, [{ ...change, before: ["two"], after: ["2"] }]);

    expect(apply).toThrow("CHANGES.md: louder looks for lines that");
    expect(apply).toThrow(problem);
  });
});
