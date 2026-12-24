// How a place in a text is written, in every stored record and between the modules. The rules that make, compare and find
// a place belong to `core.locator`. Why each field is there: docs/adr/001-what-a-reader-keeps.md.
import * as z from "zod/mini";
import { refusalOf, wholeNumberField, type SchemasOf, type StoredField } from "./stored-fields.ts";

/**
 * A place in the text of an edition: one letter, found again with another font, screen or engine.
 *
 * It holds no page number, because pages change with every setting, and no path into the book's HTML (a CFI), because
 * cleaning or replacing the engine changes that.
 */
export interface Locator {
  /** The number of the chapter in the reading order of the file, from 0. */
  readonly chapter: number;
  /**
   * How many characters of the chapter stand before the place, counted by the rule `countingRule`.
   *
   * A character is one UTF-16 unit, here and wherever text is measured in a stored record. `length`, `slice` and the
   * offsets of a browser count the same way, so nobody has to convert. A letter is one unit, most emoji are two or more.
   */
  readonly charactersBefore: number;
  /** The version of the rule that says which characters count, from 1. A new rule makes the old counts a rough hint. */
  readonly countingRule: number;
  /** The text on both sides of the place. When it disagrees with the count, the words win. */
  readonly around: {
    /** The end of the text before the place. Empty at the beginning of a chapter. */
    readonly before: string;
    /** The text from the place on. Empty in a chapter without text, such as a picture. */
    readonly after: string;
  };
  /** The share of the chapter's characters that lies before the place, 0 to 1: the last hint when the words are gone. */
  readonly progress: number;
  /**
   * Only in a recording: the whole seconds of all of it, at its own speed, that lie before the place. The text fields then say
   * nothing: no characters and no words around it. `chapter` and `progress` mean the same in both.
   */
  readonly secondsBefore?: number | undefined;
}

/**
 * The longest text that one side of a place may hold, in characters. A place points at a book and is no copy of it. The
 * writer takes less (about 40 before and 60 after), so that it can change its mind without a storage step.
 */
const MOST_CHARACTERS_AROUND = 200;

function aroundField(field: string): StoredField<string> {
  const refusal = refusalOf(
    field,
    `a text of at most ${String(MOST_CHARACTERS_AROUND)} characters`,
  );
  // because `z.maxLength` counts an emoji as one, and a character is a UTF-16 unit everywhere else
  return z
    .string(refusal)
    .check(z.refine((text) => text.length <= MOST_CHARACTERS_AROUND, refusal));
}

function progressField(field: string): StoredField<number> {
  const refusal = refusalOf(field, "a number from 0 to 1");
  return z.number(refusal).check(z.gte(0, refusal), z.lte(1, refusal));
}

/**
 * Describes a field that holds a place, for `defineRecord` and `defineFact`.
 *
 * @param field - The name of the field, for the sentence of a refusal.
 *
 * @remarks
 * It promises a `Readonly<Locator>`, which is the same: a kind takes only what JSON can hold, and the compiler believes
 * that of the copy that `Readonly` makes, but not of an interface, to which another file could add a field.
 *
 * @example
 * // as `PLACE` of `core.locator` has it
 * fields: { locator: locatorField("locator") }
 */
export function locatorField(field: string): StoredField<Readonly<Locator>> {
  return z.object(
    {
      chapter: wholeNumberField(`${field}.chapter`, { min: 0 }),
      charactersBefore: wholeNumberField(`${field}.charactersBefore`, { min: 0 }),
      countingRule: wholeNumberField(`${field}.countingRule`, { min: 1 }),
      around: z.object(
        {
          before: aroundField(`${field}.around.before`),
          after: aroundField(`${field}.around.after`),
        },
        refusalOf(`${field}.around`, "the words before and after the place"),
      ),
      progress: progressField(`${field}.progress`),
      secondsBefore: z.optional(wholeNumberField(`${field}.secondsBefore`, { min: 0 })),
    } satisfies SchemasOf<Locator>,
    refusalOf(field, "a place, an object with the fields of `Locator`"),
  );
}
