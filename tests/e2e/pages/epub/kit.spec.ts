// The engine for EPUB keeps its promises where the browser unpacks the book, and not Node.
import { OPENER_KIT } from "@app/core/contracts/kit";
import { makeOversizedBook, readBook, readRecord } from "@app/samples";
import { makeNoise } from "@app/engines/books/kit";
import { makeEpub } from "../../../../packages/engines/src/formats/epub/test/epub-files.ts";
import { expect, test } from "../../support/test.ts";
import type { GivenBooks } from "./page.ts";

const asText = (book: Uint8Array): string => Buffer.from(book).toString("base64");

/** One with a cover, one with a megabyte that is no chapter, and one of which the second half is missing. */
const BOOKS: GivenBooks = {
  sound: asText(readBook("childs-garden")),
  large: asText(makeEpub({ files: { "OEBPS/sea.png": makeNoise(1024 * 1024) } })),
  damaged: asText(readBook("damaged-cut")),
};

test.beforeEach(({ page }) => page.goto("/epub/"));

for (const { promise } of OPENER_KIT) {
  test(`the engine for EPUB ${promise}`, ({ page }) =>
    page.evaluate(([one, books]) => window.runEpubPromise(one, books), [promise, BOOKS] as const));
}

test("opens a book in Bulgarian, and stops one that is larger than it says", async ({ page }) => {
  const open = (book: Uint8Array): Promise<string> =>
    page.evaluate((one) => window.openEpub(one), asText(book));
  expect(await open(readBook("chestnut-yard"))).toBe(readRecord("chestnut-yard").title);
  const lying = makeOversizedBook({ unpackedBytes: 50 * 1024 * 1024, claimedBytes: 1000 });
  expect(await open(lying)).toBe("READER_FILE_DAMAGED");
});
