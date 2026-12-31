// What the stress model is asked for a sentence, and what its answer means: a small network that has read many Bulgarian texts and
// says for every word of several syllables which vowel is stressed, "въ̀лна" or "вълна̀".
import type { Lists } from "../lists.ts";
import type { Item, WordItem } from "./items.ts";
import { isVowel } from "./rules.ts";

/** One question: numbers for the network. Rows lie one behind the other. */
export interface StressQuestion {
  /** The words that are asked about. */
  readonly words: readonly WordItem[];
  /** The numbers of the pieces of the sentence. */
  readonly pieces: readonly number[];
  /** For each piece the number of its word, or -1. */
  readonly wordOfPiece: readonly number[];
  /** For each word its letters, filled up to the longest with 0. */
  readonly letters: readonly number[];
  /** For each word the places of its vowels, filled up with 0 to `mostVowels`. */
  readonly vowelPlaces: readonly number[];
  readonly isVowelPlace: readonly boolean[];
  /** 1 for a word with a capital. */
  readonly capitals: readonly number[];
  readonly longest: number;
  readonly mostVowels: number;
}

const ALPHABET = "абвгдежзийклмнопрстуфхцчшщъьюя";
/** 0 fills up, 1 is an unknown letter. */
const numberOfLetter = (letter: string): number =>
  ALPHABET.includes(letter) ? ALPHABET.indexOf(letter) + 2 : 1;

/** The most pieces that the network takes. What is behind them it does not see. */
const MOST_PIECES = 256;
const LONGEST_WORD = 100;

/** A part of a sentence between two spaces or signs, and where each of its letters stands. */
interface Run {
  readonly letters: string;
  readonly places: readonly number[];
}

const RUNS = /[!-/:-@[-`{-~\p{P}]|[^\s!-/:-@[-`{-~\p{P}]+/gu;

/** Takes letters and their accents apart, as the list of the pieces has them. */
function cutRuns(sentence: string): readonly Run[] {
  return [...sentence.toLowerCase().matchAll(RUNS)].map(({ 0: run, index }) => {
    const apart = Array.from(run).map((letter) => letter.normalize("NFD"));
    return {
      letters: apart.join(""),
      places: apart.flatMap((parts, at) => Array.from(parts).map(() => index + at)),
    };
  });
}

interface Piece {
  readonly number: number;
  readonly place: number;
}

/** Cuts a run into the longest pieces that the list has. When something is left over, the whole run is unknown. */
function cutPieces(
  { letters, places }: Run,
  pieces: ReadonlyMap<string, number>,
): readonly Piece[] {
  const found: Piece[] = [];
  const unknown = [{ number: pieces.get("[UNK]") ?? 0, place: places[0] ?? 0 }];
  if (letters.length > LONGEST_WORD) return unknown;
  let from = 0;
  while (from < letters.length) {
    let to = letters.length;
    const begin = from === 0 ? "" : "##";
    while (to > from && !pieces.has(begin + letters.slice(from, to))) to -= 1;
    const number = pieces.get(begin + letters.slice(from, to));
    if (to === from || number === undefined) return unknown;
    found.push({ number, place: places[from] ?? 0 });
    from = to;
  }
  return found;
}

/** The sentence as the network reads it, and where its words stand. */
function writeSentence(items: readonly Item[]): {
  readonly text: string;
  readonly words: readonly Placed[];
} {
  let text = "";
  const words: Placed[] = [];
  for (const item of items) {
    const from = text.length;
    text += item.kind === "word" ? writeWord(item) : item.text;
    if (item.kind === "word" && item.vowelCount > 1) words.push({ item, from, to: text.length });
  }
  return { text, words };
}

interface Placed {
  readonly item: WordItem;
  readonly from: number;
  readonly to: number;
}

/** The original hands the network a stressed "е" of a short word as one letter, and so do we. */
const writeWord = ({ plain, vowelCount, stresses }: WordItem): string =>
  vowelCount === 1 && stresses?.length === 1 ? plain.replace("е", "ѐ").replace("Е", "Ѐ") : plain;

const fill = (row: readonly number[], length: number): readonly number[] => [
  ...row,
  ...Array.from({ length: length - row.length }, () => 0),
];

const vowelsOf = (word: string): readonly number[] =>
  Array.from(word).flatMap((letter, at) => (isVowel(letter) ? [at] : []));

/** Asks about one sentence. Returns nothing when all its stresses are known. */
function askAbout(items: readonly Item[], lists: Lists): StressQuestion | undefined {
  const { text, words } = writeSentence(items);
  if (words.every(({ item }) => item.stresses !== undefined)) return undefined;
  const own = cutRuns(text)
    .flatMap((run) => cutPieces(run, lists.pieces))
    .slice(0, MOST_PIECES - 2);
  const longest = Math.max(...words.map(({ item }) => item.word.length));
  const mostVowels = Math.max(2, ...words.map(({ item }) => item.vowelCount));
  return {
    words: words.map(({ item }) => item),
    pieces: [
      lists.pieces.get("[CLS]") ?? 0,
      ...own.map(({ number }) => number),
      lists.pieces.get("[SEP]") ?? 0,
    ],
    wordOfPiece: [
      -1,
      ...own.map(({ place }) => words.findIndex(({ from, to }) => from <= place && place < to)),
      -1,
    ],
    letters: words.flatMap(({ item }) => fill(Array.from(item.word).map(numberOfLetter), longest)),
    vowelPlaces: words.flatMap(({ item }) => fill(vowelsOf(item.word), mostVowels)),
    isVowelPlace: words.flatMap(({ item }) =>
      Array.from({ length: mostVowels }, (_, at) => at < item.vowelCount),
    ),
    capitals: words.map(({ item }) => (item.word.startsWith(item.plain.charAt(0)) ? 0 : 1)),
    longest,
    mostVowels,
  };
}

/** Whether a sentence ends with this sign and the space behind it. */
const endsSentence = (items: readonly Item[], at: number): boolean => {
  const [sign, space] = [items[at], items[at + 1]];
  return (
    sign?.kind === "sign" &&
    ".!?…".includes(sign.text) &&
    space?.kind === "sign" &&
    space.text === " "
  );
};

/** Cuts a text into sentences, because the network reads one at a time, and asks about each. */
export function askForStresses(items: readonly Item[], lists: Lists): readonly StressQuestion[] {
  const questions: StressQuestion[] = [];
  let from = 0;
  for (const at of items.keys()) {
    if (at < items.length - 1 && !endsSentence(items, at)) continue;
    const question = askAbout(items.slice(from, at + 1), lists);
    if (question !== undefined) questions.push(question);
    from = at + 1;
  }
  return questions;
}

/** Takes over an answer: for every word so many numbers as it could have vowels, and the largest one is the stress. */
export function takeStresses(question: StressQuestion, answer: ArrayLike<number>): void {
  for (const [at, word] of question.words.entries()) {
    if (word.stresses !== undefined) continue;
    const row = Array.from(
      { length: word.vowelCount },
      (_, vowel) => answer[at * question.mostVowels + vowel] ?? 0,
    );
    word.stresses = [row.indexOf(Math.max(...row))];
  }
}
