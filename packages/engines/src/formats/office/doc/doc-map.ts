// The beginning of a Word document from before 2007: what kind it is, how long its texts are, and where in the other streams each list
// lies. After the description that Microsoft has published ([MS-DOC]), which calls this the File Information Block.
import type { Bytes } from "@app/core/contracts";
import { u16, u32 } from "@app/engines/books";

/** Where a list lies in the stream of the tables. */
export interface Region {
  readonly from: number;
  readonly length: number;
}

/** The lists that are read here, each by its number in the block. */
const LISTS = {
  styles: 1,
  footnoteMarks: 2,
  footnoteTexts: 3,
  letterLooks: 12,
  paragraphLooks: 13,
  bookmarkNames: 21,
  bookmarkPlaces: 22,
  pieces: 33,
  shapePlaces: 40,
  endnoteMarks: 46,
  endnoteTexts: 47,
  drawings: 50,
  boxTexts: 56,
  listPlans: 73,
  lists: 74,
} as const;

/** The name of a list. */
export type ListName = keyof typeof LISTS;

/** The texts of a document. They stand in one line, in this order. */
const TEXTS = ["main", "footnotes", "headers", "macros", "remarks", "endnotes", "boxes"] as const;

/** What the beginning says. */
export interface DocMap {
  /** Whether Word 97 or a later one has written it. The ones before have another order of things. */
  readonly isKnown: boolean;
  readonly isLocked: boolean;
  /** The stream with the lists: there are two, and only one holds. */
  readonly tables: "0Table" | "1Table";
  readonly region: (name: ListName) => Region;
  /** Where a text begins and ends, counted in letters. */
  readonly textAt: (name: (typeof TEXTS)[number]) => { readonly from: number; readonly to: number };
}

/** Every document of Word begins with this number. */
const WORD = 0xa5ec;
/** The number of Word 97. */
const WORD_97 = 0xc1;
const [LENGTHS, PLACES] = [76, 154];

/** Reads the beginning of the stream "WordDocument". */
export function readDocMap(bytes: Bytes): DocMap {
  const flags = u16(bytes, 10);
  const lengths = TEXTS.map((_, at) => u32(bytes, LENGTHS + at * 4));
  return {
    isKnown: u16(bytes, 0) === WORD && u16(bytes, 2) >= WORD_97,
    isLocked: (flags & 0x100) !== 0,
    tables: (flags & 0x200) === 0 ? "0Table" : "1Table",
    region: (name) => {
      const at = PLACES + LISTS[name] * 8;
      return { from: u32(bytes, at), length: u32(bytes, at + 4) };
    },
    textAt: (name) => {
      const number = TEXTS.indexOf(name);
      const from = lengths.slice(0, number).reduce((sum, length) => sum + length, 0);
      return { from, to: from + (lengths[number] ?? 0) };
    },
  };
}
