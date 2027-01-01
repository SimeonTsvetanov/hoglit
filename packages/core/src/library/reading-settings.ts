// How a reader wants the pages. Why each field is there: docs/adr/001-what-a-reader-keeps.md, "The settings".
import * as z from "zod/mini";
import {
  defineRecord,
  filledTextField,
  type RecordKind,
  refusalOf,
  type SchemasOf,
  type StoredField,
  wholeNumberField,
} from "../contracts/index.ts";

/** The settings that a book remembers for itself. */
interface OfOneBook {
  /** The name of one of our fonts, or the id of a font that the reader has added. */
  readonly font?: string | undefined;
  /** The size of the letters, in CSS pixels. */
  readonly size?: number | undefined;
  /** The height of a line, times the size. */
  readonly lineSpacing?: number | undefined;
  /** Whether the styles of the book are used too. */
  readonly usesPublisherStyle?: boolean | undefined;
  /** How a page of a fixed size stands in the window, as in a comic: whole, or as wide as the window. Missing: whole. */
  readonly fit?: "page" | "width" | undefined;
}

/** The settings that belong to the reader, whatever the book. */
interface OfEveryBook {
  /** The free space on the left of the text, and as much again on the right, in CSS pixels. */
  readonly margins?: number | undefined;
  /** The name of a page colour, or the id of a pair that the reader has made. Missing: it follows the look. */
  readonly pageColour?: string | undefined;
  /** How many pages stand side by side in a large window. Missing: as the window allows. */
  readonly columns?: 1 | 2 | undefined;
  /** Whether one page follows the other, or the whole book is one roll that is scrolled down. Missing: pages. */
  readonly flow?: "pages" | "roll" | undefined;
  /** Whether a word may be divided at the end of a line, where the browser knows the language of the book. Missing: no. */
  readonly usesHyphens?: boolean | undefined;
  /** How warm the light over the pages is, in percent of the warmest. Missing: 0, no such light. */
  readonly warmLight?: number | undefined;
  /** Whether the volume keys of the phone turn the pages. Missing: yes. */
  readonly turnsWithVolume?: boolean | undefined;
}

/** What the reader has chosen. A field that is missing was never chosen: the app then takes its own value. */
export interface ReadingSettings extends OfOneBook, OfEveryBook {}

/** The id of the record with what the reader has chosen last. The other records have the id of their book. */
export const READER_SETTINGS_ID = "app";

/** A number that is more than nothing. The storage keeps what the reader chose, and the screen says how far one can go. */
function lengthField(field: string): StoredField<number> {
  const refusal = refusalOf(field, "a number that is larger than 0");
  return z.number(refusal).check(z.gt(0, refusal));
}

/** The kind `readingSettings`: one record for the reader and one for each book that was opened. */
export const READING_SETTINGS: RecordKind<ReadingSettings> = defineRecord({
  name: "readingSettings",
  version: 12,
  fields: {
    font: z.optional(filledTextField("font")),
    size: z.optional(lengthField("size")),
    lineSpacing: z.optional(lengthField("lineSpacing")),
    usesPublisherStyle: z.optional(z.boolean(refusalOf("usesPublisherStyle", "true or false"))),
    fit: z.optional(z.literal(["page", "width"], refusalOf("fit", '"page" or "width"'))),
    margins: z.optional(lengthField("margins")),
    pageColour: z.optional(filledTextField("pageColour")),
    columns: z.optional(z.literal([1, 2], refusalOf("columns", "1 or 2"))),
    flow: z.optional(z.literal(["pages", "roll"], refusalOf("flow", '"pages" or "roll"'))),
    usesHyphens: z.optional(z.boolean(refusalOf("usesHyphens", "true or false"))),
    warmLight: z.optional(wholeNumberField("warmLight", { min: 0, max: 100 })),
    turnsWithVolume: z.optional(z.boolean(refusalOf("turnsWithVolume", "true or false"))),
  } satisfies SchemasOf<ReadingSettings>,
});

const FOR_ONE_BOOK = ["font", "size", "lineSpacing", "usesPublisherStyle", "fit"] as const;
const FOR_EVERY_BOOK = [
  "margins",
  "pageColour",
  "columns",
  "flow",
  "usesHyphens",
  "warmLight",
  "turnsWithVolume",
] as const;

/** Takes out of a record or a change the fields with these names, and leaves out those that nobody chose. */
function pick(
  settings: ReadingSettings,
  names: readonly (keyof ReadingSettings)[],
): ReadingSettings {
  return Object.fromEntries(
    names.flatMap((name) => (settings[name] === undefined ? [] : [[name, settings[name]]])),
  );
}

/** Returns the settings that a book remembers for itself. */
export const settingsOfOneBook = (settings: ReadingSettings): ReadingSettings =>
  pick(settings, FOR_ONE_BOOK);

/** Returns settings after a new choice. What the choice does not name stays; `undefined` takes a field back to the app's own. */
export function changeSettings(
  before: ReadingSettings | undefined,
  change: ReadingSettings,
): ReadingSettings {
  const untouched = ALL.filter((name) => !Object.hasOwn(change, name));
  return { ...pick(before ?? {}, untouched), ...pick(change, ALL) };
}

const ALL = [...FOR_ONE_BOOK, ...FOR_EVERY_BOOK] as const;

/**
 * Says how a book has to look.
 *
 * A book without a record begins with what the reader has chosen last, in any book. From then on it has one, and what is
 * chosen elsewhere does not change it: a field that is missing there was not chosen for this book, and the app takes its own.
 *
 * @param reader - The record {@link READER_SETTINGS_ID}.
 * @param book - The record of the book, when it has one.
 */
export function settleSettings(
  reader: ReadingSettings = {},
  book: ReadingSettings = reader,
): ReadingSettings {
  return { ...pick(book, FOR_ONE_BOOK), ...pick(reader, FOR_EVERY_BOOK) };
}
