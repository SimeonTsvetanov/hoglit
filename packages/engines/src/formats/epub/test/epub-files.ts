// Small books for the tests of this engine.
import type { Bytes } from "@app/core/contracts";
import { packFiles } from "@app/engines/books/kit";

/** The parts of a small book. What is left out is right. */
export interface EpubParts {
  /** What stands in `<metadata>`. */
  readonly metadata?: string;
  /** More lines for `<manifest>`, which has one chapter already. */
  readonly items?: string;
  /** More files, by their path, or others in place of the usual ones. */
  readonly files?: Readonly<Record<string, string | Bytes>>;
}

const CONTAINER = `<?xml version="1.0"?>
<container><rootfiles><rootfile full-path="OEBPS/book.opf"/></rootfiles></container>`;
const CHAPTER = "<html><body><p>Once there was a sea.</p></body></html>";

/** Packs a book with one chapter, `OEBPS/one.xhtml`, and its package document `OEBPS/book.opf`. */
export function makeEpub({ metadata = "", items = "", files = {} }: EpubParts = {}): Bytes {
  const all = {
    "META-INF/container.xml": CONTAINER,
    "OEBPS/book.opf": `<package xmlns:dc="http://purl.org/dc/elements/1.1/">
      <metadata>${metadata}</metadata>
      <manifest>
        <item id="one" href="one.xhtml" media-type="application/xhtml+xml"/>${items}
      </manifest>
      <spine><itemref idref="one"/></spine>
    </package>`,
    "OEBPS/one.xhtml": CHAPTER,
    ...files,
  };
  return packFiles(all);
}
