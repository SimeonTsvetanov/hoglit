// The first test is the check itself; the others prove on made-up apps that it would find something.
import { fileURLToPath } from "node:url";
import { ALL_BOOKS, readBook } from "@app/samples";
import { describe, expect, it } from "vitest";
import { writeMadeUpFiles } from "./made-up-files.ts";
import { findShippedSamples } from "./shipped-samples.ts";

const BOOK = "samples/shelf/tale/book.epub";
const SHELF = "samples/src/index.ts";
const PACKED = new Map([["packed-tale", new TextEncoder().encode("the bytes of a packed tale")]]);

/** Returns the root of a made-up repository with one sample and an app with the given files. */
function writeRepository(app: Readonly<Record<string, string>>): string {
  return writeMadeUpFiles({
    "app/index.html": '<!doctype html><script type="module" src="/src/main.ts"></script>',
    [BOOK]: "the bytes of a tale",
    [SHELF]: 'export const tale = "a tale";',
    ...app,
  });
}

describe("the built app", () => {
  it("holds nothing of the sample shelf", async () => {
    const root = fileURLToPath(new URL("../..", import.meta.url));
    const books = new Map(ALL_BOOKS.map((name) => [name, readBook(name)]));

    expect(await findShippedSamples({ root, books })).toEqual([]);
  });
});

describe("findShippedSamples", () => {
  it.each([
    ["the address of a book", BOOK, `alert(new URL("../../${BOOK}", import.meta.url));`],
    ["the text of a file", BOOK, `import book from "../../${BOOK}?raw"; alert(book);`],
    ["the code of the shelf", SHELF, `import { tale } from "../../${SHELF}"; alert(tale);`],
  ])("finds %s", async (_, file, entry) => {
    const root = writeRepository({ "app/src/main.ts": entry });

    expect(await findShippedSamples({ root, books: PACKED })).toEqual([
      `${file} is in the built app, and samples are only for tests. Remove what brings it there.`,
    ]);
  });

  it.each([
    ["a file of the shelf", "the bytes of a tale", BOOK],
    ["a book that is packed for a test", "the bytes of a packed tale", "packed-tale"],
  ])("finds a copy of %s under another name", async (_, bytes, sample) => {
    const root = writeRepository({
      "app/src/main.ts": "alert(1);",
      "app/public/welcome.bin": bytes,
    });

    expect(await findShippedSamples({ root, books: PACKED })).toEqual([
      `app/public/welcome.bin, a copy of ${sample}, is in the built app, and samples are only for tests. ` +
        "Remove what brings it there.",
    ]);
  });

  it("finds nothing in an app without them", async () => {
    const root = writeRepository({ "app/src/main.ts": "alert(1);" });

    expect(await findShippedSamples({ root, books: PACKED })).toEqual([]);
  });
});
