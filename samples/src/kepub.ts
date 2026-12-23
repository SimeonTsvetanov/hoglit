// Turns an unpacked EPUB into a KEPUB, the form in which the shop of Kobo sells books. It is the same EPUB, but every
// sentence stands in a <span> of its own, which a Kobo needs to remember a place. A reader app has to look through them.
//
// The form was read on 2026-12-23 in kepubify 4.0.4 (MIT, github.com/pgaskin/kepubify, kepub/transform.go), which its author
// compared with bought books. Nothing of its code is here. Left out: the style that it adds for the spaces around a page, and
// the spans around pictures.
import type { Files } from "./files.ts";

/**
 * Text up to a sign that ends a sentence, with one more sign and the space after it; or what is left. An ellipsis alone ends
 * nothing: a Kobo cuts so, and a place in a book from its shop counts these pieces.
 */
const PIECE = /.*?[.!?]['"”’“…]?[\t\n\f\r ]+|.+$/gs;
const TAG = /(<[^>]+>)/;
const NEW_PARAGRAPH = /^<(p|h[1-6])[ >]/;

/** Returns the files of the KEPUB: the pages of the book with their spans, everything else untouched. */
export function toKepub(files: Files): Files {
  return new Map(
    [...files].map(([path, bytes]) => {
      const page = new TextDecoder().decode(bytes);
      const hasText = path.endsWith(".xhtml") && !page.includes("<nav");
      return [path, hasText ? new TextEncoder().encode(addSpans(page)) : bytes];
    }),
  );
}

/** Works for pages of headings and paragraphs only, which is all that chestnut-yard has. */
function addSpans(page: string): string {
  const start = page.indexOf("<body>") + "<body>".length;
  const end = page.lastIndexOf("</body>");
  let paragraph = 0;
  let piece = 0;
  const span = (text: string): string => {
    piece += 1;
    return `<span class="koboSpan" id="kobo.${String(paragraph)}.${String(piece)}">${text}</span>`;
  };
  const body = page
    .slice(start, end)
    .split(TAG)
    .map((part) => {
      if (NEW_PARAGRAPH.test(part)) {
        paragraph += 1;
        piece = 0;
      }
      return part.startsWith("<") || part.trim() === "" ? part : part.replaceAll(PIECE, span);
    })
    .join("");
  const wrapped = `<div id="book-columns"><div id="book-inner">${body}</div></div>`;
  return `${page.slice(0, start)}\n${wrapped}\n${page.slice(end)}`;
}
