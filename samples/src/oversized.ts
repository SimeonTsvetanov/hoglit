// Books that are too large, made while a test runs. They are functions and not samples, because the limits belong to whoever
// opens a book (docs/SPEC.md, E-04), so the test says how much is too much.
import { constants, crc32, deflateRawSync } from "node:zlib";
import type { Files } from "./files.ts";
import { packBook } from "./pack-book.ts";
import { storeFile, type PackedFile } from "./zip.ts";

/** How large a book shall be. */
export interface Oversize {
  /** The size of its package document when it is unpacked. The packed book stays about a thousand times smaller. */
  readonly unpackedBytes: number;
  /** The size that the archive claims instead: a smaller one is a lie that shows only while the file is unpacked. */
  readonly claimedBytes?: number;
}

const MEGABYTE = 1024 * 1024;
/** Spaces are allowed after the end of an XML file, so the book is right in everything but its size. */
const SPACES = Buffer.alloc(MEGABYTE, " ");

/**
 * Makes a sound book huge. The size is in the package document, which every program has to read first.
 *
 * @param files - The files of the book.
 * @throws {@link RangeError} when the size is below that of the document itself, when the archive would have to claim 4 GB
 * or more, or when a size is no whole number.
 */
export function inflateBook(
  files: Files,
  { unpackedBytes, claimedBytes = unpackedBytes }: Oversize,
): Uint8Array<ArrayBuffer> {
  const [path, document] = findPackage(files);
  refuseBelow(document.length, { name: "unpackedBytes", asked: unpackedBytes });
  refuseBelow(0, { name: "claimedBytes", asked: claimedBytes });
  const padded = padWithSpaces(document, unpackedBytes);
  const rest = new Map([...files].filter(([other]) => other !== path));
  return packBook(rest, [{ path, method: "deflated", unpackedSize: claimedBytes, ...padded }]);
}

/**
 * Adds small files to a book until its archive holds this many, `mimetype` counted.
 *
 * @throws {@link RangeError} when the book alone has more files, or when the count is no whole number.
 */
export function crowdBook(files: Files, count: number): Uint8Array<ArrayBuffer> {
  const own = files.size + 1;
  refuseBelow(own, { name: "count", asked: count });
  const extras = Array.from({ length: count - own }, (_, index) =>
    storeFile(`EPUB/extra/${String(index + 1)}.txt`, Buffer.from("extra")),
  );
  return packBook(files, extras);
}

/** Refuses NaN and fractions as well: they would make a book of another size than asked, without a word. */
function refuseBelow(least: number, { name, asked }: { name: string; asked: number }): void {
  if (Number.isSafeInteger(asked) && asked >= least) return;
  throw new RangeError(
    `${name} is ${String(asked)}. Ask for a whole number, at least ${String(least)}.`,
  );
}

function findPackage(files: Files): readonly [path: string, document: Uint8Array] {
  const found = [...files].find(([path]) => path.endsWith(".opf"));
  if (found === undefined) throw new Error("The book has no .opf file: take a sound one.");
  return found;
}

/**
 * Packs a document with spaces behind it, without ever holding the whole: a megabyte of spaces is packed once, and its bytes
 * are repeated. A full flush makes that possible. It ends a piece on a whole byte, and no later piece looks back over it.
 */
function padWithSpaces(
  document: Uint8Array,
  size: number,
): Pick<PackedFile, "checksum" | "packed"> {
  const count = Math.floor((size - document.length) / MEGABYTE);
  const rest = SPACES.subarray(0, (size - document.length) % MEGABYTE);
  const piece = { finishFlush: constants.Z_FULL_FLUSH };
  const megabyte = deflateRawSync(SPACES, piece);
  const repeated = Array.from({ length: count }, () => megabyte);
  let checksum = crc32(document);
  for (let done = 0; done < count; done += 1) checksum = crc32(SPACES, checksum);
  return {
    checksum: crc32(rest, checksum),
    packed: Buffer.concat([deflateRawSync(document, piece), ...repeated, deflateRawSync(rest)]),
  };
}
