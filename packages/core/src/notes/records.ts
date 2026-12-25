// The kind that keeps bookmarks, highlights and notes. Why each field is there: docs/adr/001-what-a-reader-keeps.md.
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

/** A place in a book that the reader has marked. Its id is a random one. */
export interface Note {
  readonly bookId: string;
  /** The edition in whose text the places are counted. */
  readonly editionId: string;
  /** A place alone, or a text with a colour. */
  readonly what: "bookmark" | "highlight";
  readonly from: Locator;
  /** Only of a highlight: the place behind its last letter. */
  readonly to?: Locator | undefined;
  /**
   * The words of the highlight, or how the text goes on at a bookmark. They are kept beside the places, because the notes stay
   * when the book leaves the shelf.
   */
  readonly quote: string;
  /** Only of a highlight: the code of its colour, of which this version may not know every one. */
  readonly colour?: string | undefined;
  /** What the reader has written. Without it there is only the mark. */
  readonly text?: string | undefined;
  /** When it was made, in milliseconds since 1970-01-01 UTC. */
  readonly madeAt: number;
  /** When it was last changed. Of two devices the later one wins. */
  readonly changedAt: number;
}

/** A note as it comes from the storage, with its id. */
export type KeptNote = Stored<Note>;

/** The storage step that began the notes. */
const NOTES_STEP = 26;

/** The kind `note`. */
export const NOTE: RecordKind<Note> = defineRecord({
  name: "note",
  version: NOTES_STEP,
  fields: {
    bookId: filledTextField("bookId"),
    editionId: filledTextField("editionId"),
    what: z.enum(["bookmark", "highlight"], refusalOf("what", '"bookmark" or "highlight"')),
    from: locatorField("from"),
    to: z.optional(locatorField("to")),
    // Empty at a place without text behind it, such as a picture.
    quote: z.string(refusalOf("quote", "a text")),
    colour: z.optional(filledTextField("colour")),
    text: z.optional(filledTextField("text")),
    madeAt: wholeNumberField("madeAt", { min: 0 }),
    changedAt: wholeNumberField("changedAt", { min: 0 }),
  } satisfies SchemasOf<Note>,
});
