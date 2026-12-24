// Files and small books for the tests of this engine.
import type { BookFile, Bytes } from "@app/core/contracts";
import { packBook } from "@app/samples";

/** Makes the file that an engine reads out of bytes in memory. */
export function fileOf(bytes: Bytes): BookFile {
  const read: BookFile["read"] = (from, to) =>
    Promise.resolve({ ok: true, value: bytes.slice(from, to) });
  return { size: bytes.length, read };
}

/** A file that remembers which parts of it were read. */
export interface WatchedFile extends BookFile {
  /** Where each part began and how long it was, in the order of the reading. */
  readonly parts: { readonly from: number; readonly length: number }[];
}

/** Wraps a file, to see what of it was read. */
export function watchFile(file: BookFile): WatchedFile {
  const parts: { readonly from: number; readonly length: number }[] = [];
  return {
    size: file.size,
    parts,
    read: async (from, to) => {
      const part = await file.read(from, to);
      if (part.ok) parts.push({ from, length: part.value.length });
      return part;
    },
  };
}

/** Makes bytes that cannot be packed smaller, and that are the same each time. */
export function makeNoise(length: number): Bytes {
  let state = 1;
  return Uint8Array.from({ length }, () => {
    state = (state * 48_271) % 2_147_483_647;
    return state & 0xff;
  });
}

/** How the list at the end of a ZIP begins each of its lines: "PK", 1, 2. */
const LINE_SIGN = [0x50, 0x4b, 1, 2];
/** Where the name stands in such a line. */
const NAME_PLACE = 46;

/**
 * Finds the line of a file in the list of a ZIP, to write something wrong there.
 *
 * @returns The line, from its beginning to the end of the archive. A write into it changes `zip`.
 */
export function findListLine(zip: Bytes, path: string): DataView<ArrayBuffer> {
  const name = new TextEncoder().encode(path);
  const hasAt = (bytes: ArrayLike<number>, place: number): boolean =>
    Array.from(bytes).every((byte, index) => zip[place + index] === byte);
  const start = zip.findIndex(
    (byte, place) =>
      byte === LINE_SIGN[0] && hasAt(LINE_SIGN, place) && hasAt(name, place + NAME_PLACE),
  );
  if (start === -1) throw new Error(`The archive has no ${path}.`);
  return new DataView(zip.buffer, zip.byteOffset + start);
}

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
  const encoder = new TextEncoder();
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
  return packBook(
    new Map(
      Object.entries(all).map(([path, content]) => [
        path,
        typeof content === "string" ? encoder.encode(content) : content,
      ]),
    ),
  );
}
