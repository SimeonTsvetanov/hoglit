// The two kinds of the dictionaries. Why each field is there: docs/adr/001-what-a-reader-keeps.md.
import * as z from "zod/mini";
import {
  defineRecord,
  filledTextField,
  type Locator,
  locatorField,
  type RecordKind,
  refusalOf,
  type SchemasOf,
  type Stored,
  wholeNumberField,
} from "../contracts/index.ts";

/** A dictionary that the reader has added. Its id is the fingerprint of the one file in which it lies on the device. */
export interface Dictionary {
  /** What the dictionary calls itself. */
  readonly name: string;
  /** How many words can be looked up in it. */
  readonly wordCount: number;
  readonly bytes: number;
  /** Where in the file its parts end: `engine.dictionary` has written it so. */
  readonly indexBytes: number;
  /** How its texts are written, in the word of the engine that reads them, of which this version may not know every one. */
  readonly form: string;
  /** Of two dictionaries the older one answers first. */
  readonly addedAt: number;
}

/** A word that the reader has looked up, with the sentence in which it stood. Its id is a random one. */
export interface SavedWord {
  /** As it stands in the book. */
  readonly word: string;
  /** As the dictionary writes it, when that is another form: "begin" for "began". */
  readonly headword?: string | undefined;
  /** The first meaning, so that the list can be read without the dictionary. */
  readonly meaning?: string | undefined;
  /** Kept beside the place, because the words stay when the book leaves the shelf. */
  readonly sentence: string;
  readonly bookId: string;
  /** The edition in whose text the place is counted. */
  readonly editionId: string;
  readonly place: Locator;
  /** When it was looked up last, in milliseconds since 1970-01-01 UTC. */
  readonly savedAt: number;
}

/** A saved word as it comes from the storage, with its id. */
export type KeptWord = Stored<SavedWord>;

/** The storage step that began both kinds. */
const LOOKUP_STEP = 28;

/** The kind `dictionary`. */
export const DICTIONARY: RecordKind<Dictionary> = defineRecord({
  name: "dictionary",
  version: LOOKUP_STEP,
  fields: {
    name: filledTextField("name"),
    wordCount: wholeNumberField("wordCount", { min: 1 }),
    bytes: wholeNumberField("bytes", { min: 1 }),
    indexBytes: wholeNumberField("indexBytes", { min: 1 }),
    form: filledTextField("form"),
    addedAt: wholeNumberField("addedAt", { min: 0 }),
  } satisfies SchemasOf<Dictionary>,
});

/** The kind `savedWord`. */
export const SAVED_WORD: RecordKind<SavedWord> = defineRecord({
  name: "savedWord",
  version: LOOKUP_STEP,
  fields: {
    word: filledTextField("word"),
    headword: z.optional(filledTextField("headword")),
    meaning: z.optional(filledTextField("meaning")),
    // Empty when nothing stands around the word, as in a heading of one word.
    sentence: z.string(refusalOf("sentence", "a text")),
    bookId: filledTextField("bookId"),
    editionId: filledTextField("editionId"),
    place: locatorField("place"),
    savedAt: wholeNumberField("savedAt", { min: 0 }),
  } satisfies SchemasOf<SavedWord>,
});
