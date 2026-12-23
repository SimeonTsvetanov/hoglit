// The abbreviations whose point does not end a sentence, by language. A table and not a rule, because nothing in the
// letters tells "ул." from the last word of a sentence.

/** The abbreviations of one language, in small letters and without their last point: "mr", "т.е". */
export interface Abbreviations {
  /**
   * The letters it is written with, by their name in Unicode. Of the languages in the table, one never gets the rows of
   * another in the same letters, where the same word may mean something else: see {@link abbreviationsFor}.
   */
  readonly alphabet: "Latin" | "Cyrillic";
  /** Never the end of a sentence, whatever follows: "Mr. Hill", "ул. „Кестенова“". */
  readonly neverLast: ReadonlySet<string>;
  /**
   * No end when a number follows, else a word like any other: "No. 14" and "“No.” He left", "10 ч. 15 мин." and "в 18 ч.
   * Мира". An abbreviation that can end a sentence and is never followed by a number needs no row: "etc.", "и т.н.".
   */
  readonly notBeforeNumber: ReadonlySet<string>;
}

/** Makes a set of the words in a line: a table of words is read, not parsed by eye between quotation marks. */
function words(...lines: readonly string[]): ReadonlySet<string> {
  return new Set(lines.flatMap((line) => line.split(" ")));
}

/**
 * The table. A new abbreviation is a word in one of the lines below, a new language one more entry. Both need an example in
 * `abbreviations.test.ts`, which names each word that has none.
 *
 * What is also an ordinary word belongs in the second list or nowhere: "тел." is "телефон" before a number, else a wire;
 * "ген." can be "генерал", but also the last word of "важен ген."; "и пр." ends a sentence more often than "пр. Хр." goes on.
 * A capital letter alone needs no row, it is taken for an initial.
 */
export const ABBREVIATIONS: Readonly<Record<string, Abbreviations>> = {
  bg: {
    alphabet: "Cyrillic",
    neverLast: words(
      "ул бул пл гр с обл р жк бл вх ет ап", // addresses and places
      "проф доц д-р инж арх акад г-н г-жа г-ца св хр ив", // before a name
      "вж срв напр т.е т.нар стр гл чл кн табл фиг", // in the middle of a sentence
    ),
    notBeforeNumber: words("г ч мин сек лв ст т бр ал тел ок"),
  },
  en: {
    alphabet: "Latin",
    neverLast: words(
      "mr mrs ms messrs mme mlle dr prof rev st mt", // before a name
      "capt col gen lieut lt maj sgt",
      "e.g i.e cf viz vs approx", // in the middle of a sentence
      "p pp vol vols ch",
    ),
    notBeforeNumber: words("no nos chap fig jan feb mar apr jun jul aug sept sep oct nov dec"),
  },
};

/**
 * Chooses the abbreviations to look for in a text.
 *
 * @remarks
 * The rows of its own language, and those of every language in another alphabet: they can do no harm, and many files name
 * a wrong language, so a Bulgarian book may well say "en". For a language that is unknown or not in the table all rows
 * hold, because an abbreviation of one language is seldom the last word of a sentence in another.
 *
 * @param language - A language tag, such as "bg" or "en-GB".
 * @param table - The table to choose from. Only a test gives another one, because the real table has no two languages in one
 * alphabet yet.
 */
export function abbreviationsFor(
  language: string | undefined,
  table: Readonly<Record<string, Abbreviations>> = ABBREVIATIONS,
): readonly Abbreviations[] {
  const [name = ""] = (language ?? "").toLowerCase().split(/[-_]/);
  const own = table[name];
  return Object.values(table).filter((row) => row === own || row.alphabet !== own?.alphabet);
}
