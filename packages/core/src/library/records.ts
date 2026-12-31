// The kinds of record behind the shelf. Why each field is there: docs/adr/001-what-a-reader-keeps.md. A text and a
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

/** The reader wants to read the book. It counts until they begin it: the place of the book is newer then. */
export interface Wish {
  /** Milliseconds since 1970-01-01 UTC. */
  readonly since: number;
  /** Where it stands among the wishes: the smallest comes first. A wish can go before all others, so it can be below 0. */
  readonly place: number;
}

/** What the reader says of a book that they have finished. Each part can be missing. */
export interface Opinion {
  /** From 1 to 5: how much they liked it. */
  readonly paws?: number | undefined;
  /** One sentence to remember it by. */
  readonly sentence?: string | undefined;
}

/** A book of paper that stands on the shelf of the app: it has a title and no file. */
export interface PaperBook {
  /** Milliseconds since 1970-01-01 UTC. Missing while the reader has not begun it. */
  readonly startedAt?: number | undefined;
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
  /** Milliseconds since 1970-01-01 UTC. Missing for a book that was finished before version 0.77. */
  readonly finishedAt?: number | undefined;
  readonly wish?: Wish | undefined;
  readonly opinion?: Opinion | undefined;
  /** Only a book of paper has it. */
  readonly paper?: PaperBook | undefined;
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

const momentField = (field: string): StoredField<number> => wholeNumberField(field, { min: 0 });

const wishSchema = z.object(
  {
    since: momentField("wish.since"),
    place: z.number(refusalOf("wish.place", "a number, the smallest for the first wish")),
  } satisfies SchemasOf<Wish>,
  refusalOf("wish", "since when the book is wanted, and its place among the wishes"),
);

/** The most paws that a book can get. */
export const MOST_PAWS = 5;

const opinionSchema = z.object(
  {
    paws: z.optional(wholeNumberField("opinion.paws", { min: 1 })),
    sentence: z.optional(filledTextField("opinion.sentence")),
  } satisfies SchemasOf<Opinion>,
  refusalOf("opinion", "what the reader says of the book: paws, a sentence, or both"),
);

const paperSchema = z.object(
  { startedAt: z.optional(momentField("paper.startedAt")) } satisfies SchemasOf<PaperBook>,
  refusalOf("paper", "a book of paper, with the moment at which it was begun when it is known"),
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
    finishedAt: z.optional(momentField("finishedAt")),
    wish: z.optional(wishSchema),
    opinion: z.optional(opinionSchema),
    paper: z.optional(paperSchema),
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

/** The storage step that began the goal of a year. */
const YEAR_GOAL_STEP = 33;

/** The kind `yearGoal`: how many books the reader wants to finish in a year. Its id is that year, YYYY. */
export const YEAR_GOAL: RecordKind<{ readonly books: number }> = defineRecord({
  name: "yearGoal",
  version: YEAR_GOAL_STEP,
  fields: { books: wholeNumberField("books", { min: 1 }) },
});

/** A shelf that the reader has made and named, with the books in their order. */
export interface OwnShelf {
  /** As the reader has written it. */
  readonly name: string;
  /** Milliseconds since 1970-01-01 UTC. */
  readonly madeAt: number;
  /** The ids of the books, the first one first. One that has left the library can still be named here for a moment. */
  readonly books: readonly string[];
}

/** So many letters fit on one line of a phone, or on two. */
export const LONGEST_SHELF_NAME = 40;

/** The kind `ownShelf`. Its version is the number of the storage step that begins it. */
export const OWN_SHELF: RecordKind<OwnShelf> = defineRecord({
  name: "ownShelf",
  version: 34,
  fields: {
    name: filledTextField("name"),
    madeAt: wholeNumberField("madeAt", { min: 0 }),
    books: z.array(filledTextField("books"), refusalOf("books", "a list with the ids of books")),
  } satisfies SchemasOf<OwnShelf>,
});
