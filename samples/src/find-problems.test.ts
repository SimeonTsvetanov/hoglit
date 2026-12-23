// The rules of the shelf: the real one keeps them, and a made-up one that breaks a rule is refused.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { listPaths, readFolder, type Files } from "./files.ts";
import { findProblems, findStrays, type NameLists } from "./find-problems.ts";
import { SHELF_NAMES } from "./names.ts";

const TEXT = "Long ago.\n";
const DAY = "2026-12-23";
const RECORD = {
  title: "A tale",
  author: "Somebody",
  language: "en",
  shows: "one line",
  licence: "public domain",
  freeBecause: "Somebody died in 1800.",
  source: { address: "https://example.org/tale.txt", fetched: DAY, fingerprint: "a1".repeat(32) },
  changes: "nothing",
  fingerprint: createHash("sha256").update(TEXT).digest("hex"),
};

function makeFiles(files: Readonly<Record<string, string>>): Files {
  return new Map(
    Object.entries(files).map(([path, text]) => [path, new TextEncoder().encode(text)]),
  );
}

/** Returns the lists of names of a shelf that holds only texts. */
function listTexts(...text: readonly string[]): NameLists {
  return { book: [], text, marked: [] };
}

/** Returns what is wrong on a shelf with one tale, whose record has some fields changed. */
function judgeRecord(change: object): readonly string[] {
  const record = JSON.stringify({ ...RECORD, ...change });
  const files = makeFiles({ "tale/record.json": record, "tale/text.txt": TEXT });
  return findProblems(files, listTexts("tale"));
}

/** Returns what is wrong on a shelf with these files beside a good record of a tale. */
function judgeFiles(
  files: Readonly<Record<string, string>>,
  lists: NameLists = listTexts("tale"),
): readonly string[] {
  const record = { "tale/record.json": JSON.stringify(RECORD) };
  return findProblems(makeFiles({ ...record, ...files }), lists);
}

describe("the shelf", () => {
  it("keeps its rules", () => {
    expect(findProblems(readFolder("shelf"), SHELF_NAMES)).toEqual([]);
  });

  it("is the only place for samples", () => {
    expect(findStrays(listPaths(""))).toEqual([]);
  });

  it.each(["tale.epub", "books/tale.epub", "src/tale.epub", ".hidden/tale.epub"])(
    "is where a book from beside it has to go: %s",
    (path) => {
      expect(findStrays(["README.md", "src/zip.ts", "shelf/tale/book.epub", path])).toEqual([
        `samples/${path}: only shelf/ holds samples. Move it there, with a record.`,
      ]);
    },
  );

  it("is small: every clone of the repository carries it", () => {
    const lists = listTexts("tale", "novel");
    const half = "a".repeat(500_000);
    const [size] = judgeFiles({ "tale/text.txt": half, "novel/text.txt": half }, lists);

    expect(size).toMatch(
      /^The shelf takes \d+ bytes, at most 1000000 are allowed\. Take a smaller sample/,
    );
  });
});

describe("a record", () => {
  it.each([
    { name: "the text is free, and it says why", change: {} },
    {
      name: "its author allows it, and wants to be named",
      change: { licence: "CC BY 4.0", freeBecause: undefined, attribution: "A tale by Somebody" },
    },
    {
      name: "it is ours",
      change: { licence: "ours", freeBecause: undefined, source: { written: DAY } },
    },
  ])("is enough when $name", ({ change }) => {
    expect(judgeRecord(change)).toEqual([]);
  });

  it.each([
    { name: "no licence", change: { licence: undefined }, field: "licence" },
    { name: "a licence nobody decided", change: { licence: "CC BY-SA 4.0" }, field: "licence" },
    { name: "no source", change: { source: undefined }, field: "source" },
    { name: "no reason why it is free", change: { freeBecause: undefined }, field: "freeBecause" },
    { name: "an empty reason", change: { freeBecause: " " }, field: "freeBecause" },
    {
      name: "a name to give that it does not give",
      change: { licence: "CC BY 4.0", freeBecause: undefined },
      field: "attribution",
    },
    {
      name: "a source without an address",
      change: { source: { ...RECORD.source, address: "a friend" } },
      field: "source.address",
    },
    {
      name: "a source at an address that is not safe",
      change: { source: { ...RECORD.source, address: "http://example.org/tale.txt" } },
      field: "source.address",
    },
    {
      name: "a source with half an address",
      change: { source: { ...RECORD.source, address: "https:tale.txt" } },
      field: "source.address",
    },
    {
      name: "a source at an address of one computer only",
      change: { source: { ...RECORD.source, address: "https://localhost/tale.txt" } },
      field: "source.address",
    },
    {
      name: "a source with words after its address",
      change: { source: { ...RECORD.source, address: "https://example.org/tale.txt and more" } },
      field: "source.address",
    },
    {
      name: "a source with a name and a password in its address",
      change: { source: { ...RECORD.source, address: "https://me:word@example.org/tale.txt" } },
      field: "source.address",
    },
    {
      name: "a source with a field that nobody knows",
      change: { source: { ...RECORD.source, day: DAY } },
      field: "source",
    },
    {
      name: "a source whose fingerprint was never written",
      change: { source: { ...RECORD.source, fingerprint: "0".repeat(64) } },
      field: "source.fingerprint",
    },
    {
      name: "a source without a day",
      change: { source: { ...RECORD.source, fetched: "yesterday" } },
      field: "source.fetched",
    },
    {
      name: "a source without a fingerprint",
      change: { source: { ...RECORD.source, fingerprint: undefined } },
      field: "source.fingerprint",
    },
    {
      name: "a source for what we say we wrote",
      change: { licence: "ours", freeBecause: undefined },
      field: "source.written",
    },
    { name: "nothing about changes", change: { changes: undefined }, field: "changes" },
  ])("is refused with $name", ({ change, field }) => {
    expect(judgeRecord(change)[0]).toMatch(`tale: record.json, ${field}: `);
  });

  it("is refused with what to do next", () => {
    expect(judgeRecord({ licence: undefined })).toEqual([
      "tale: record.json, licence: it is missing or not one of the values allowed: see samples/src/record.ts.",
    ]);
  });

  it("is refused with a field that nobody knows", () => {
    expect(judgeRecord({ licens: "public domain" })).toEqual([
      "tale: record.json, the record: nobody reads licens: correct the name or take it out.",
    ]);
  });

  it("is refused when it is not JSON", () => {
    const files = { "tale/record.json": "title: A tale", "tale/text.txt": TEXT };

    expect(judgeFiles(files)).toEqual([
      "tale: record.json, the record: it is not JSON; open the file in an editor, which marks the place.",
    ]);
  });

  it("is refused when the sample has changed since", () => {
    expect(judgeFiles({ "tale/text.txt": "Not so long ago.\n" })).toEqual([
      "tale: the sample is not the one of its record.json. When the change is wanted, describe it there and write the " +
        "fingerprint bd3c271fe8c8084a422000bc44793d4dc4df6821f199004f72c873901fa971b8; otherwise bring the old file back.",
    ]);
  });
});

describe("a folder on the shelf", () => {
  const good = { "tale/text.txt": TEXT };

  it("needs a record", () => {
    expect(judgeFiles({ ...good, "novel/text.txt": TEXT }, listTexts("tale", "novel"))).toEqual([
      "novel: there is no record.json, so nobody knows whether we may have it. " +
        "Write one like those beside it, or take the sample away.",
    ]);
  });

  it("needs a sample", () => {
    expect(judgeFiles({})).toEqual([
      "tale: there is a record and no sample: add the file, or take the record away.",
    ]);
  });

  it.each([
    { name: "a second sample", file: "tale/marked.txt", holds: "text.txt, marked.txt" },
    { name: "a file that nobody expects", file: "tale/notes.md", holds: "text.txt, notes.md" },
    { name: "a book beside a text", file: "tale/book/a.opf", holds: "text.txt, book/" },
    { name: "a hidden file", file: "tale/.book.epub", holds: "text.txt, .book.epub" },
  ])("holds nothing else, such as $name", ({ file, holds }) => {
    expect(judgeFiles({ ...good, [file]: TEXT })).toEqual([
      `tale: it holds ${holds}. Beside its record a folder holds one of these and nothing else: ` +
        "book.epub, book/, text.txt or marked.txt.",
    ]);
  });

  it("holds a sample whose form is known", () => {
    expect(judgeFiles({ "tale/tale.pdf": TEXT })).toEqual([
      expect.stringMatching(/^tale: it holds tale\.pdf\. Beside its record/),
    ]);
  });

  it("holds a book without the file that is written while it is packed", () => {
    const files = { "tale/book/a.opf": TEXT, "tale/book/mimetype": TEXT };

    expect(judgeFiles(files, { ...listTexts(), book: ["tale"] })).toContain(
      "tale: take book/mimetype out: pack-book.ts writes it, and it would be there twice.",
    );
  });

  it("has its name in the list of what it holds", () => {
    expect(judgeFiles(good, { ...listTexts(), marked: ["tale"] })).toEqual([
      'tale: samples/src/names.ts lists it under another kind than "text", which it holds: move the name there.',
    ]);
  });

  it("has a name by which a test can ask", () => {
    expect(judgeFiles(good, listTexts())).toEqual([
      "tale: no test can ask for it: add its name to samples/src/names.ts.",
    ]);
  });

  it("is there for every name", () => {
    expect(judgeFiles(good, listTexts("tale", "novel"))).toEqual([
      "novel is in samples/src/names.ts, but the shelf has no such folder: add it.",
    ]);
  });

  it("is not left out by a file that lies loose", () => {
    expect(judgeFiles({ ...good, "novel.epub": TEXT })).toEqual([
      "novel.epub lies loose on the shelf: give it a folder of its own, with a record.",
    ]);
  });
});
