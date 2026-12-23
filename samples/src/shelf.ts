// Where a test asks for a sample by its name.
import { cutInHalf, lookLocked, losePackage } from "./broken-books.ts";
import { readFolder, type Files } from "./files.ts";
import { packHostileBook } from "./hostile.ts";
import { toKepub } from "./kepub.ts";
import { readMarks, type MarkedText } from "./marked-text.ts";
import type {
  BookName,
  MadeBookName,
  MarkedTextName,
  PlainTextName,
  ShelfName,
  SoundBookName,
} from "./names.ts";
import { crowdBook, inflateBook, type Oversize } from "./oversized.ts";
import { packBook } from "./pack-book.ts";
import { parseRecord, type SampleRecord } from "./record.ts";
import { RECORD_FILE, takeSample, UNPACKED_BOOK } from "./sample.ts";

/** The book from which the KEPUB and the damaged, locked and too large books are made: ours, small, and in Bulgarian. */
const MODEL = "chestnut-yard";

const MAKERS: Readonly<Record<MadeBookName, () => Uint8Array<ArrayBuffer>>> = {
  "chestnut-yard-kepub": () => packBook(toKepub(readUnpacked(MODEL))),
  "damaged-cut": () => cutInHalf(readUnpacked(MODEL)),
  "damaged-package": () => losePackage(readUnpacked(MODEL)),
  hostile: () => packHostileBook(readUnpacked("hostile")),
  locked: () => lookLocked(readUnpacked(MODEL)),
};

/** Returns a book as the file that a reader would pick. */
export function readBook(name: BookName): Uint8Array<ArrayBuffer> {
  return isMade(name) ? MAKERS[name]() : readSample(name);
}

/** Returns a chapter as plain text, with an empty line between paragraphs. */
export function readText(name: PlainTextName): string {
  return new TextDecoder().decode(readSample(name)).trimEnd();
}

/** Returns a chapter in which it is marked by hand where each sentence ends. */
export function readMarkedText(name: MarkedTextName): MarkedText {
  return readMarks(new TextDecoder().decode(readSample(name)));
}

/**
 * Returns what is known about a sample: its title, author and language as the book names them, and where it is from.
 *
 * @param name - For the KEPUB it is the record of the book that it was made from, with the fingerprint of that book.
 */
export function readRecord(name: ShelfName | SoundBookName): SampleRecord {
  const folder = name === "chestnut-yard-kepub" ? MODEL : name;
  const json = readFolder(`shelf/${folder}`).get(RECORD_FILE);
  const parsed = parseRecord(new TextDecoder().decode(json));
  if ("mistakes" in parsed) {
    throw new Error(`samples/shelf/${folder}/${RECORD_FILE}: ${parsed.mistakes.join("; ")}`);
  }
  return parsed.record;
}

/**
 * Makes a book that is right in everything but its size. With a claimed size it lies about that.
 *
 * @throws {@link RangeError} when the size is below that of its package document, or when it would have to claim 4 GB or more.
 */
export function makeOversizedBook(size: Oversize): Uint8Array<ArrayBuffer> {
  return inflateBook(readUnpacked(MODEL), size);
}

/**
 * Makes a book whose archive holds this many files, `mimetype` counted: a few of the book, the rest small and unused.
 *
 * @throws {@link RangeError} when the book alone has more files.
 */
export function makeCrowdedBook(count: number): Uint8Array<ArrayBuffer> {
  return crowdBook(readUnpacked(MODEL), count);
}

function isMade(name: BookName): name is MadeBookName {
  return Object.hasOwn(MAKERS, name);
}

function readUnpacked(name: ShelfName): Files {
  return readFolder(`shelf/${name}/${UNPACKED_BOOK}`);
}

function readSample(name: ShelfName): Uint8Array<ArrayBuffer> {
  const sample = takeSample(readFolder(`shelf/${name}`));
  if (sample === undefined) {
    throw new Error(
      `samples/shelf/${name} does not hold one sample. \`pnpm test samples\` says what is wrong there.`,
    );
  }
  return sample;
}
