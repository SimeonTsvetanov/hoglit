// The list of the words, in a form of our own: each dictionary writes and orders it in another way, and some in a wrong one.
// Written once, when the dictionary is added. Then a word is found in it without reading more than a few others, however long
// it is.
//
// First how many words there are, then where each stands, then the words, in the order of their folded forms.
import type { Bytes } from "@app/core/contracts";
import { foldText } from "@app/core/text";

/** One word of a dictionary, and where its text lies. */
export interface Entry {
  /** Under which it is found. */
  readonly word: string;
  /** What the text is about, when that is another form: the text of "began" is that of "begin". */
  readonly headword?: string | undefined;
  readonly from: number;
  readonly bytes: number;
}

/** So long are the two lengths and the two numbers of an entry. */
const ENTRY_HEAD = 12;

/** Most words are folded already, and there can be a million. */
const FOLDED = /^[a-z\d]+(?: [a-z\d]+)*$/;
const fold = (word: string): string => (FOLDED.test(word) ? word : foldText(word));

const compare = (one: string, other: string): number => {
  if (one === other) return 0;
  return one < other ? -1 : 1;
};

/** Writes the list. */
export function writeIndex(entries: readonly Entry[]): Bytes {
  const encoder = new TextEncoder();
  const inOrder = entries
    .map((entry) => ({ entry, key: fold(entry.word) }))
    .filter(({ key }) => key !== "") // a word of signs alone, such as "!", nobody can select
    .toSorted((one, other) => compare(one.key, other.key));
  const texts = inOrder.map(({ entry: { word, headword = "" } }) => ({
    word: encoder.encode(word),
    headword: encoder.encode(headword === word ? "" : headword),
  }));
  const wordsAt = 4 + 4 * inOrder.length;
  const length = texts.reduce(
    (sum, { word, headword }) => sum + ENTRY_HEAD + word.length + headword.length,
    wordsAt,
  );
  const list = new Uint8Array(length);
  const view = new DataView(list.buffer);
  view.setUint32(0, inOrder.length);
  let at = wordsAt;
  for (const [i, { word, headword }] of texts.entries()) {
    const { from = 0, bytes = 0 } = inOrder[i]?.entry ?? {};
    view.setUint32(4 + 4 * i, at);
    view.setUint16(at, word.length);
    view.setUint16(at + 2, headword.length);
    view.setUint32(at + 4, from);
    view.setUint32(at + 8, bytes);
    list.set(word, at + ENTRY_HEAD);
    list.set(headword, at + ENTRY_HEAD + word.length);
    at += ENTRY_HEAD + word.length + headword.length;
  }
  return list;
}

/** Returns how many words a written list has. */
export function countWordsIn(list: Bytes): number {
  return viewOf(list).getUint32(0);
}

/** Finds every entry of a word. Of two that are folded alike, such as "polish" and "Polish", both are found. */
export function findEntries(list: Bytes, folded: string): readonly Entry[] {
  const view = viewOf(list);
  const count = view.getUint32(0);
  const entryAt = (i: number): Entry => readEntry(list, view, view.getUint32(4 + 4 * i));
  let [low, high] = [0, count];
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (compare(fold(entryAt(middle).word), folded) < 0) low = middle + 1;
    else high = middle;
  }
  const found: Entry[] = [];
  for (let i = low; i < count; i += 1) {
    const entry = entryAt(i);
    if (fold(entry.word) !== folded) break;
    found.push(entry);
  }
  return found;
}

const viewOf = ({ buffer, byteOffset, length }: Bytes): DataView =>
  new DataView(buffer, byteOffset, length);

function readEntry(list: Bytes, view: DataView, at: number): Entry {
  const decoder = new TextDecoder();
  const wordEnd = at + ENTRY_HEAD + view.getUint16(at);
  const headword = decoder.decode(list.subarray(wordEnd, wordEnd + view.getUint16(at + 2)));
  return {
    word: decoder.decode(list.subarray(at + ENTRY_HEAD, wordEnd)),
    headword: headword === "" ? undefined : headword,
    from: view.getUint32(at + 4),
    bytes: view.getUint32(at + 8),
  };
}
