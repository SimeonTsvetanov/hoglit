// The three kinds of record behind the shelf. Why each field is there: docs/adr/001-what-a-reader-keeps.md. A text and a
// recording of one book are two editions with one `bookId`.
import * as z from "zod/mini";
import {
  defineRecord,
  type Edition,
  EDITION_FIELDS,
  filledTextField,
  type RecordKind,
  refusalOf,
  type SchemasOf,
  type StoredField,
  wholeNumberField,
} from "../contracts/index.ts";

/** The series that a book belongs to. */
export interface Series {
  readonly name: string;
  /** Its number in the series. 1.5 stands between the first and the second book. Missing when the file does not say it. */
  readonly number?: number | undefined;
}

/**
 * A book as the shelf knows it. Its id is that of the edition it began with, so the same file gives the same book on
 * every device.
 */
export interface Book {
  /** Fit to be shown, and never empty: `describeBook` makes it. */
  readonly title: string;
  /** In the order of the file. Empty when it names none. */
  readonly authors: readonly string[];
  readonly series?: Series | undefined;
  /** A language tag, such as "bg". */
  readonly language?: string | undefined;
  /** Milliseconds since 1970-01-01 UTC. New when the same file is added again. */
  readonly addedAt: number;
  /** `false` once the reader took it off. The record stays, so that past reading keeps its title and its authors. */
  readonly isOnShelf: boolean;
  readonly isFinished: boolean;
}

/** Says that the original file of an edition is on this device. A book that is off the shelf has no such record. */
export interface OriginalFile {
  /** The size of the file. */
  readonly bytes: number;
}

/** The storage step that began all three kinds: the version of a kind is the number of its last step. */
const BOOKS_STEP = 4;
/** The storage step that gave an edition its recording. */
const RECORDINGS_STEP = 16;

function yesOrNoField(field: string): StoredField<boolean> {
  return z.boolean(refusalOf(field, "true or false"));
}

const seriesSchema = z.object(
  {
    name: filledTextField("series.name"),
    number: z.optional(z.number(refusalOf("series.number", "a number, such as 2 or 1.5"))),
  } satisfies SchemasOf<Series>,
  refusalOf("series", "a series: its name, and the number of the book when it is known"),
);

/** The kind `book`. */
export const BOOK: RecordKind<Book> = defineRecord({
  name: "book",
  version: BOOKS_STEP,
  fields: {
    title: filledTextField("title"),
    authors: z.array(
      filledTextField("authors"),
      refusalOf("authors", "a list of names, empty when none is known"),
    ),
    series: z.optional(seriesSchema),
    language: z.optional(filledTextField("language")),
    addedAt: wholeNumberField("addedAt", { min: 0 }),
    isOnShelf: yesOrNoField("isOnShelf"),
    isFinished: yesOrNoField("isFinished"),
  } satisfies SchemasOf<Book>,
});

/** The kind `edition`. Its fields stand in `core.contracts`, because engines and statistics read them too. */
export const EDITION: RecordKind<Edition> = defineRecord({
  name: "edition",
  version: RECORDINGS_STEP,
  fields: EDITION_FIELDS,
});

/** The kind `file`. The bytes themselves are no record: `platform.storage` keeps them under the same id. */
export const FILE: RecordKind<OriginalFile> = defineRecord({
  name: "file",
  version: BOOKS_STEP,
  fields: { bytes: wholeNumberField("bytes", { min: 0 }) } satisfies SchemasOf<OriginalFile>,
});
