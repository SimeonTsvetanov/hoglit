// Every sign of a book stands on the page as it was written: the letters of other languages, dashes, tildes and the signs of
// a printer, also those that our reading fonts do not have. Nothing is left out, replaced or translated. The book is written
// here, so that the spec knows each of its signs.
import { packBook } from "@app/samples";
import { shelfOf, waitUntilTapsCount } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import { BOOK_FILE } from "./book-file.ts";

/** One paragraph for each kind, as the file has it. */
const LINES = [
  "Dashes and marks: - ‐ ‑ – — ― ~ ˜ ∼ … „ “ ” « » ‹ › ‚ ‘ ’ ′ ″ § ¶ † ‡ • · № ™ © ® ° ± × ÷ ½ ¼ ¿ ¡",
  "Money and arrows: € £ ¥ ₽ ₴ ₺ ¢ → ← ↑ ↓ ⇒ ∑ ∫ √ ∞ ≠ ≤ ≥ ∀ ∃",
  "More Latin: ő ű ł č ř ş ā ē ī ū ñ ç ø å æ œ ß þ ð ḍ ṭ ệ",
  "More Cyrillic: ѣ ѫ ѭ ѧ і ї є ґ ә ғ қ ң ө ұ ү һ ђ ћ љ њ џ",
  "Greek: Ἐν ἀρχῇ ἦν ὁ λόγος",
  "Chinese, Japanese, Korean: 漢字 简体 かな カナ 한글",
  "Arabic and Hebrew: العربية עברית",
  "Hindi and Thai: हिन्दी ไทย",
  "Pictures: 🦔 📚 👩‍💻 ♥ ☆ ♪",
  "Accents that stand apart: e\u0301 a\u0308 и\u0306",
];

/** The same signs written the long way, which a file may do: they are the signs, and not the letters of their names. */
const WRITTEN_LONG = "<p>Named: &#8212; &#x2026; &#160;&#xAB;x&#xBB; &amp; &lt;</p>";
const READ_LONG = "Named: — … \u00A0«x» & <";

const chapter =
  '<html xmlns="http://www.w3.org/1999/xhtml" lang="en"><head><title>Signs</title></head><body>' +
  `${LINES.map((line) => `<p>${line}</p>`).join("")}${WRITTEN_LONG}</body></html>`;

const FILES = {
  "META-INF/container.xml":
    '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles>' +
    '<rootfile full-path="book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
  "book.opf":
    '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id">' +
    '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">signs</dc:identifier>' +
    "<dc:title>Signs</dc:title><dc:language>en</dc:language></metadata><manifest>" +
    '<item id="text" href="text.xhtml" media-type="application/xhtml+xml"/></manifest>' +
    '<spine><itemref idref="text"/></spine></package>',
  "text.xhtml": chapter,
};

const BOOK = packBook(
  new Map(Object.entries(FILES).map(([path, text]) => [path, new TextEncoder().encode(text)])),
);

test.use({ viewport: { width: 420, height: 1400 } }); // all of them on one page

test("every sign of a book stands on the page as written, is drawn, and is not offered for translation", async ({
  page,
}) => {
  await page.route(BOOK_FILE, (route) => route.fulfill({ body: Buffer.from(BOOK) }));
  await page.goto("/reader/");
  await shelfOf(page).getByRole("button", { name: "Signs" }).click();
  await waitUntilTapsCount(page);
  const frame = page.frames().find((one) => one.url() === "about:srcdoc");
  if (frame === undefined) throw new Error("No book is open.");
  await expect.poll(() => frame.evaluate(() => document.querySelectorAll("p").length)).toBe(11);

  const shown = await frame.evaluate(() =>
    Array.from(document.querySelectorAll("p"), (line) => line.textContent),
  );
  expect(shown).toEqual([...LINES, READ_LONG]);

  // Drawn: each sign that is no space takes room on its line, in our font or in one of the device.
  const unseen = await frame.evaluate(() => {
    const hidden: string[] = [];
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let text = texts.nextNode(); text !== null; text = texts.nextNode()) {
      const signs = new Intl.Segmenter().segment(text.nodeValue ?? "");
      for (const { segment, index } of signs) {
        if (segment.trim() === "") continue;
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + segment.length);
        const { width, height } = range.getBoundingClientRect();
        if (width <= 0 || height <= 0) hidden.push(segment);
      }
    }
    return hidden;
  });
  expect(unseen).toEqual([]);

  expect(await frame.evaluate(() => document.documentElement.getAttribute("translate"))).toBe("no");
});
