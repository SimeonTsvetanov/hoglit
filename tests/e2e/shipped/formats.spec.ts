// The books that are no EPUB, in the app as it ships: each kind has an engine of its own that comes with the first book of it.
import { makeChm, makeDoc, makeDocx, makeFb2, makeMhtml, makeMobi, makeOdt } from "@app/samples";
import { answersOn, type FileToPick, pick } from "../support/given-files.ts";
import {
  passFirstRunByHand,
  readerOf,
  readShownWords,
  shelfOf,
  waitUntilTapsCount,
} from "../support/open-book.ts";
import { expect, test } from "../support/test.ts";
import { waitUntilKept } from "./versions.ts";

const fileOf = (name: string, text: string | Uint8Array): FileToPick => ({
  name,
  mimeType: "",
  buffer: Buffer.from(text),
});
const SECTION = "<section><title><p>One</p></title><p>The sea was calm.</p></section>";
/** "Море" as an old program wrote it, in Windows-1251. */
const OLD_LETTERS = Uint8Array.of(0xcc, 0xee, 0xf0, 0xe5);

for (const { kind, file, title, words } of [
  {
    kind: "FB2",
    file: fileOf("a.fb2", makeFb2({ bodies: `<body>${SECTION}</body>` })),
    title: /./,
    words: "The sea was calm.",
  },
  {
    kind: "MOBI",
    file: fileOf("e.mobi", makeMobi({ text: "<h1>One</h1><p>The sea was calm.</p>" })),
    title: "The sea",
    words: "The sea was calm.",
  },
  {
    kind: "AZW3",
    file: fileOf(
      "f.azw3",
      makeMobi({
        files: [
          {
            skeleton: "<html><body></body></html>",
            parts: [{ at: 12, html: "<h1>One</h1><p>The sea was calm.</p>" }],
          },
        ],
      }),
    ),
    title: "The sea",
    words: "The sea was calm.",
  },
  {
    kind: "MHTML",
    file: fileOf(
      "j.mhtml",
      makeMhtml({
        html: "<html><head><title>The sea</title></head><body><p>The sea was calm.</p></body></html>",
      }),
    ),
    title: "The sea",
    words: "The sea was calm.",
  },
  { kind: "CHM", file: fileOf("i.chm", makeChm()), title: "The sea", words: "There was a sea." },
  { kind: "DOC", file: fileOf("h.doc", makeDoc()), title: "The sea", words: "there was a sea." },
  { kind: "DOCX", file: fileOf("g.docx", makeDocx()), title: "The sea", words: "there was a sea." },
  { kind: "ODT", file: fileOf("h.odt", makeOdt()), title: "The sea", words: "there was a sea." },
  {
    kind: "RTF",
    file: fileOf(
      "i.rtf",
      String.raw`{\rtf1\ansi{\info{\title The sea}}The sea was {\b calm}.\par}`,
    ),
    title: "The sea",
    words: "The sea was",
  },
  {
    kind: "SFB",
    file: fileOf("b.sfb", "|\tMira Hill\n|\tThe sea\n\n\tThe sea was calm.\n"),
    title: "The sea",
    words: "The sea was calm.",
  },
  {
    kind: "Markdown",
    file: fileOf("c.md", "# The sea\n\nThe sea was *calm*, and long.\n"),
    title: "The sea",
    words: "The sea was",
  },
  {
    kind: "HTML",
    file: fileOf("d.html", "<title>The sea</title><p>The sea was calm."),
    title: "The sea",
    words: "The sea was calm.",
  },
  { kind: "TXT", file: fileOf("море.txt", OLD_LETTERS), title: "море", words: "Море" },
]) {
  test(`${kind} comes onto the shelf and opens, and is there again without a connection`, async ({
    page,
    context,
  }) => {
    await page.goto("/");
    await passFirstRunByHand(page);
    await waitUntilKept(page);
    await pick(page, [file]);
    const book = shelfOf(page).locator("[data-book]");
    await expect(book).toHaveCount(1);
    await expect(answersOn(shelfOf(page))).toHaveCount(0);
    await book.getByRole("button", { name: title }).first().click();
    await waitUntilTapsCount(page);
    await expect(readerOf(page)).toBeVisible();
    await expect.poll(() => readShownWords(page)).toContain(words);

    await context.setOffline(true);
    await page.reload();
    await expect.poll(() => readShownWords(page)).toContain(words);
  });
}
