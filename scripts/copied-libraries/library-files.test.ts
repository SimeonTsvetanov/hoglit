// The proof that a copied library is what it says: first in a made-up one, then in every folder of the repository.
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  listLibraryFolders,
  readCopiedLibraries,
  readLibraryFiles,
} from "../shared/copied-library-folders.ts";
import { parseCopiedLibrary, SOURCE_FILE } from "../shared/copied-library.ts";
import { findProblems, gitIdOf, makeUsedFiles, type LibraryFiles } from "./library-files.ts";

const ORIGINAL = "say('a')\n";
const HEADER =
  "// Written by `pnpm copied:write` from original/a.js and CHANGES.md: change that, not this file.\n" +
  "// pen at commit c0de, MIT: LICENSE\n";

const SOURCE = {
  name: "pen",
  version: "c0de",
  license: "MIT",
  originals: { LICENSE: gitIdOf("The licence"), "original/a.js": gitIdOf(ORIGINAL) },
};

/** Returns the source.json of the library, with some fields changed or, when `undefined`, left out. */
const sourceWith = (changes: Readonly<Record<string, unknown>>): string =>
  JSON.stringify({ ...SOURCE, ...changes });

/** A library as it should be. A test changes files, or takes some away. */
function libraryWith(
  changes: Readonly<Record<string, string>> = {},
  without: readonly string[] = [],
): LibraryFiles {
  const files = {
    LICENSE: "The licence",
    "original/a.js": ORIGINAL,
    "a.js": `${HEADER}say('A')\n`,
    "a.d.ts": "export {};",
    "CHANGES.md": "## a.js\n### louder\nWhy.\n```diff\n-say('a')\n+say('A')\n```\n",
    "source.json": sourceWith({}),
    ...changes,
  };
  return new Map(Object.entries(files).filter(([path]) => !without.includes(path)));
}

describe("the folder of a copied library", () => {
  it("is right when each used file is its original with our changes", () => {
    expect(findProblems(libraryWith())).toEqual([]);
    expect(makeUsedFiles(libraryWith())).toEqual(new Map([["a.js", `${HEADER}say('A')\n`]]));
  });

  it("keeps a file in the folder that its author put it in", () => {
    const originals = { ...SOURCE.originals, "original/ui/a.js": gitIdOf(ORIGINAL) };
    const files = libraryWith({
      "original/ui/a.js": ORIGINAL,
      "source.json": sourceWith({ originals }),
    });

    expect([...makeUsedFiles(files).keys()]).toEqual(["a.js", "ui/a.js"]);
    expect(findProblems(files)).toEqual([expect.stringContaining("ui/a.js is not its original")]);
  });

  it.each([
    { name: "is changed by hand", files: libraryWith({ "a.js": `${HEADER}say('B')\n` }) },
    { name: "is missing", files: libraryWith({}, ["a.js"]) },
  ])("is wrong when a used file $name, and says what to do", ({ files }) => {
    expect(findProblems(files)).toEqual([
      "a.js is not its original with the changes of CHANGES.md. Write what you want to change there, then run " +
        "`pnpm copied:write`.",
    ]);
  });

  it.each(["ours.js", "original/ours.js"])("is wrong when code of ours hides in %s", (path) => {
    expect(findProblems(libraryWith({ [path]: "" }))).toEqual([
      expect.stringContaining(`${path} is no file of the copied library. Write our own code in`),
    ]);
  });

  it.each([
    {
      name: "an original that was touched",
      files: { "original/a.js": "say('b')\n" },
      problem: "original/a.js is not the file of pen at commit c0de. Bring it back from git",
    },
    { name: "a licence that was touched", files: { LICENSE: "Ours" }, problem: "LICENSE is not" },
    {
      name: "a change of a file that was not copied",
      files: { "CHANGES.md": "## b.js\n### other\n```diff\n-a\n```\n" },
      problem: "other changes b.js, which is no original. There are a.js.",
    },
  ])("is refused with $name", ({ files, problem }) => {
    expect(() => findProblems(libraryWith(files))).toThrow(problem);
  });

  it.each([
    { name: "no name", changes: { name: undefined } },
    { name: "no commit", changes: { version: undefined } },
    { name: "no licence", changes: { license: undefined } },
    { name: "no originals", changes: { originals: {} } },
    { name: "an id that is no text", changes: { originals: { ...SOURCE.originals, "b.js": 1 } } },
  ])("is refused when its source.json has $name", ({ changes }) => {
    expect(() => findProblems(libraryWith({ "source.json": sourceWith(changes) }))).toThrow(
      'source.json needs the texts "name", "version" and "license", and "originals"',
    );
  });

  it("is refused without one of its originals", () => {
    expect(() => findProblems(libraryWith({}, ["original/a.js"]))).toThrow(
      "there is no original/a.js in the folder",
    );
  });
});

describe("the copied libraries of this repository", () => {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const folders = listLibraryFolders(root);

  it.each(folders)(
    "%s holds the files of its author, and beside them the same files with our changes",
    (folder) => {
      expect(findProblems(readLibraryFiles(`${root}/${folder}`))).toEqual([]);
    },
  );

  it.each(folders)("%s names its commit in its README too", (folder) => {
    const files = readLibraryFiles(`${root}/${folder}`);
    const { version } = parseCopiedLibrary(files.get(SOURCE_FILE) ?? "", folder);

    expect(files.get("README.md")).toContain(`| Commit | \`${version}\``);
  });

  it("have foliate-js among them, at the commit that W1-02 tried", () => {
    // The ids were read in the repository of the author. A newer commit is a decision, and changes this test too.
    expect(readCopiedLibraries(root)).toContainEqual({
      name: "foliate-js",
      version: "78914aef4466eb960965702401634c2cb348e9b1",
      licence: "MIT",
      originals: new Map([
        ["LICENSE", "5930571b73151702a913179ef5f96313ad7d25d3"],
        ["original/epub.js", "e8bd70333accb9f9f6fb7389cb434b6805156da0"],
        ["original/epubcfi.js", "712ead5359b3d30e4a3dbf18de4ca0b9eb37a597"],
        ["original/paginator.js", "7980c20297049e38b5e5a1d44a9eee11b1fbd68e"],
      ]),
    });
  });
});
