// What is stored about one text or audio version of a book. `core.library` makes the kind of record from these fields;
// they stand here because the engines, the recorder and the statistics read an edition too.
import * as z from "zod/mini";
import { filledTextField, refusalOf, wholeNumberField, type SchemasOf } from "./stored-fields.ts";

/** How long one chapter is. Characters say where something is, words how long it takes to read. */
export interface ChapterLength {
  /** Counted by the `countingRule` of the outline, like the characters before a place in a `Locator`. */
  readonly characters: number;
  readonly words: number;
}

/**
 * One letter of the book, counted by the rule of its outline. A `Locator` says more, because it has to find its letter again
 * after a new rule.
 */
export interface TextPoint {
  /** The number of the chapter in the reading order, from 0, as in a `Locator`. */
  readonly chapter: number;
  /** The characters of that chapter before the letter. */
  readonly charactersBefore: number;
}

/** One line of the contents: a title, and the letter where its part of the book begins. Several can begin in one chapter. */
export interface ContentsEntry extends TextPoint {
  /**
   * As the book says it. May be empty. The screen then needs a name of its own, and not the number in `chapter`: a title
   * page is counted there too, so it is seldom the number that the reader expects.
   */
  readonly title: string;
  /** How deep it is nested: 0 at the top, 1 for an entry inside another, and so on. */
  readonly depth: number;
  /** The page of the printed book on which the entry begins, as the file names it: "12", "xii". Many files name none. */
  readonly printedPage?: string | undefined;
}

/** What only a walk through the whole text can tell: how long the edition is, and its contents. */
export interface Outline {
  /**
   * The version of the rule that says which characters count, from 1. After a new rule the whole outline is counted
   * again, as long as the file is there.
   */
  readonly countingRule: number;
  /** Every chapter in the reading order, at least one. The length of the edition is their sum. */
  readonly chapters: readonly ChapterLength[];
  /** The contents in the order of the book, so that they open without the file. Empty when the book has none. */
  readonly contents: readonly ContentsEntry[];
}

/**
 * One text or audio version of a book. Its id is the fingerprint of its original file, so the same file is always the same
 * edition. It stays when the book leaves the shelf, because the numbers about past reading are worked out with it.
 */
export interface Edition {
  /** The id of the book it is a version of. */
  readonly bookId: string;
  readonly medium: "text" | "audio";
  /** The format of the original file, such as "epub". Any text, so that a new format is no damage to an older app. */
  readonly format: string;
  /** The picture on the shelf. Missing when the file has none, or is gone; the app then draws one from the title. */
  readonly cover?:
    | {
        /** Under which the bytes of the picture are kept. */
        readonly fingerprint: string;
        /** What the browser needs to draw them, such as "image/jpeg". */
        readonly mediaType: string;
      }
    | undefined;
  /** Missing until the text has been counted. A recording has none: what its length and chapters are comes in wave 2. */
  readonly outline?: Outline | undefined;
}

const CHAPTERS_REFUSAL = refusalOf("outline.chapters", "a list of at least one chapter length");
const MEDIA_TYPE_REFUSAL = refusalOf("cover.mediaType", 'the type of a picture, like "image/jpeg"');

const coverSchema = z.object(
  {
    fingerprint: filledTextField("cover.fingerprint"),
    mediaType: z.string(MEDIA_TYPE_REFUSAL).check(z.regex(/^image\/[\w.+-]+$/, MEDIA_TYPE_REFUSAL)),
  } satisfies SchemasOf<NonNullable<Edition["cover"]>>,
  refusalOf("cover", "a picture: its fingerprint and its type"),
);

const chapterSchema = z.object(
  {
    characters: wholeNumberField("outline.chapters.characters", { min: 0 }),
    words: wholeNumberField("outline.chapters.words", { min: 0 }),
  } satisfies SchemasOf<ChapterLength>,
  refusalOf("outline.chapters", "a list of lengths, each with characters and words"),
);

const entrySchema = z.object(
  {
    title: z.string(refusalOf("outline.contents.title", "a text, which may be empty")),
    depth: wholeNumberField("outline.contents.depth", { min: 0 }),
    chapter: wholeNumberField("outline.contents.chapter", { min: 0 }),
    charactersBefore: wholeNumberField("outline.contents.charactersBefore", { min: 0 }),
    printedPage: z.optional(filledTextField("outline.contents.printedPage")),
  } satisfies SchemasOf<ContentsEntry>,
  refusalOf("outline.contents", "a list of entries, each with a title and where it begins"),
);

const outlineSchema = z.object(
  {
    countingRule: wholeNumberField("outline.countingRule", { min: 1 }),
    chapters: z.array(chapterSchema, CHAPTERS_REFUSAL).check(z.minLength(1, CHAPTERS_REFUSAL)),
    contents: z.array(entrySchema, refusalOf("outline.contents", "a list, empty without contents")),
  } satisfies SchemasOf<Outline>,
  refusalOf("outline", "the counted chapters and the contents"),
);

/** The fields of an {@link Edition}, for the `defineRecord` of `core.library`. */
export const EDITION_FIELDS = {
  bookId: filledTextField("bookId"),
  medium: z.enum(["text", "audio"], refusalOf("medium", '"text" or "audio"')),
  format: filledTextField("format"),
  cover: z.optional(coverSchema),
  outline: z.optional(outlineSchema),
} satisfies SchemasOf<Edition>;
