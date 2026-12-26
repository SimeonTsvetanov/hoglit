// Opens a MOBI: the old books of the Kindle and the new ones, AZW3. From here the way of a book can be read from top to bottom: its
// records, its header, its text, the chapters in it, the publication.
import type { BookFile, BookOpener, Publication, Result } from "@app/core/contracts";
import {
  createPublication,
  failDamaged,
  failLocked,
  failTooLarge,
  makeChapter,
} from "@app/engines/books";
import { describeMobi } from "./describe-mobi.ts";
import { MOBI_LIMITS } from "./limits.ts";
import { openNewText } from "./new-text.ts";
import { NONE } from "./numbers.ts";
import { openOldText } from "./old-text.ts";
import type { OpenText } from "./open-text.ts";
import { createPictures, type Pictures } from "./pictures.ts";
import { DETAIL, type MobiHeader, numberOf, readHeader } from "./read-header.ts";
import { type Index, readIndex } from "./read-index.ts";
import { readText } from "./read-text.ts";
import { openRecords, type Records } from "./records.ts";

/** Opens MOBI, PRC, AZW and AZW3 without a lock. */
export const mobiOpener: BookOpener = { open: openMobi };

/** A book in a file: its header, and the records counted from it. */
interface FoundBook {
  readonly header: MobiHeader;
  readonly records: Records;
}

async function openMobi(file: BookFile): Promise<Result<Publication>> {
  const records = await openRecords(file);
  if (!records.ok) return records;
  const first = await readBook(records.value);
  if (!first.ok) return first;
  if (first.value.header.isLocked) return failLocked("Its text is encrypted.");
  const book = await findNewest(first.value);
  if (!book.ok) return book;
  const text = await openText(book.value);
  if (!text.ok) return text;
  if (text.value.chapterCount === 0) return failDamaged("It has no text.");
  if (text.value.chapterCount > MOBI_LIMITS.chapterCount) {
    return failTooLarge("It has too many chapters.");
  }
  const pictures = createPictures(first.value.records, first.value.header);
  return { ok: true, value: describeBook(book.value.header, text.value, pictures) };
}

async function readBook(records: Records): Promise<Result<FoundBook>> {
  const record = await records.read(0);
  if (!record.ok) return record;
  const header = readHeader(record.value);
  return header === undefined
    ? failDamaged("Its first record is no header.")
    : { ok: true, value: { header, records } };
}

/** Many files hold the same book twice: for the first devices, and behind it for the new ones, with all its styles. */
async function findNewest(first: FoundBook): Promise<Result<FoundBook>> {
  const at = numberOf(first.header, DETAIL.secondBook);
  if (first.header.version >= 8 || at === NONE || at >= first.records.count) {
    return { ok: true, value: first };
  }
  const second = await readBook(first.records.startingAt(at));
  return second.ok && second.value.header.version >= 8 ? second : { ok: true, value: first };
}

async function openText({ header, records }: FoundBook): Promise<Result<OpenText>> {
  const text = await readText(records, header);
  if (!text.ok) return text;
  const index = await readContents(records, header);
  if (header.skeletons !== NONE) return openNewText(text.value, { records, header, index });
  return { ok: true, value: openOldText(text.value, header.encoding, index) };
}

/** A book without contents can be read, so a broken list of them is left out. */
async function readContents(
  records: Records,
  { contents, encoding }: MobiHeader,
): Promise<Index | undefined> {
  if (contents === NONE) return undefined;
  const index = await readIndex(records, contents, encoding);
  return index.ok ? index.value : undefined;
}

function describeBook(header: MobiHeader, text: OpenText, pictures: Pictures): Publication {
  const said = describeMobi(header);
  const description = { format: "mobi", ...said, series: undefined, cover: pictures.cover };
  return createPublication(description, {
    chapterCount: text.chapterCount,
    goalAt: text.goalAt,
    readLists: () =>
      Promise.resolve({ ok: true, value: { contents: text.contents, printedPages: [] } }),
    readChapter: (number) => {
      const chapter = makeChapter(text.readTree(number), {
        language: said.language ?? "",
        pictureAt: (address) => pictures.nameOf(text.pictureAt(address)),
        goalAt: text.goalAt,
      });
      return Promise.resolve({ ok: true, value: chapter });
    },
    readStyles: ({ file }) => Promise.resolve({ ok: true, value: text.stylesOf(file) }),
    loadPicture: pictures.load,
  });
}
