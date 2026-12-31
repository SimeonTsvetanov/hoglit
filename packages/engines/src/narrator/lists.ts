// The lists of words that the narrator needs. They come with the voices, as one file (packages/engines/src/narrator/README.md).

/** What the narrator knows of single words. */
export interface Lists {
  /** The pieces of words of the stress model, in the order of their numbers. */
  readonly pieces: ReadonlyMap<string, number>;
  /** Those of them that are whole words. */
  readonly words: { readonly has: (word: string) => boolean };
  /** Bulgarian capitals and how they are said: "БНТ" → "бе не тѐ". */
  readonly capitals: ReadonlyMap<string, string>;
  /** The same for Latin ones. */
  readonly latinCapitals: ReadonlyMap<string, string>;
  /** English words as a Bulgarian would write what is heard: "house" → "х+аус". */
  readonly english: ReadonlyMap<string, string>;
  /** Words with two or three stresses: the vowels, the main one last. A word can have several such readings. */
  readonly severalStresses: ReadonlyMap<string, readonly (readonly number[])[]>;
  /** Words whose last "а" or "я" is said as "ъ". */
  readonly endsInSchwa: ReadonlySet<string>;
  /** The same, but only behind "ще" or "да". */
  readonly endsInSchwaBehindDa: ReadonlySet<string>;
}

/** The names of the lists in their file, in their order. */
export const LIST_NAMES = [
  "pieces",
  "capitals",
  "latinCapitals",
  "english",
  "severalStresses",
  "endsInSchwa",
  "endsInSchwaBehindDa",
] as const;

/** Stands between two lists in the file. */
export const LIST_BREAK = "\f";

const pairsOf = (list: string): ReadonlyMap<string, string> =>
  new Map(
    list
      .split("\n")
      .filter((line) => line !== "")
      .map((line) => {
        const [word = "", said = ""] = line.split("\t");
        return [word, said];
      }),
  );

const readStresses = (written: string): readonly (readonly number[])[] =>
  written.split(";").map((reading) => reading.split("+").map(Number));

/** Reads the file of the lists. */
export function readLists(file: string): Lists {
  const [
    pieces = "",
    capitals = "",
    latin = "",
    english = "",
    several = "",
    schwa = "",
    behindDa = "",
  ] = file.split(LIST_BREAK);
  const numbers = new Map(pieces.split("\n").map((piece, number) => [piece, number]));
  return {
    pieces: numbers,
    words: { has: (word) => !word.startsWith("##") && numbers.has(word.normalize("NFD")) },
    capitals: pairsOf(capitals),
    latinCapitals: pairsOf(latin),
    english: pairsOf(english),
    severalStresses: new Map(
      [...pairsOf(several)].map(([word, said]) => [word, readStresses(said)]),
    ),
    endsInSchwa: new Set(schwa.split("\n")),
    endsInSchwaBehindDa: new Set(behindDa.split("\n")),
  };
}
