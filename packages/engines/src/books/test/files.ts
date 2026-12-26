// Files for the tests of the engines that open books.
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

/** Packs files into a ZIP, a text as UTF-8. In front stands the mark that every EPUB begins with. */
export function packFiles(files: Readonly<Record<string, string | Bytes>>): Bytes {
  const encoder = new TextEncoder();
  const contents = Object.entries(files).map(
    ([path, content]) =>
      [path, typeof content === "string" ? encoder.encode(content) : content] as const,
  );
  return packBook(new Map(contents));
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
