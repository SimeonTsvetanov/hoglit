// The promises of the kit under short names, and the form of an opener that breaks some of them on purpose. For the test of
// the kit only.
import type { OpenerBench } from "./opener-kit.ts";

/** One opener that is wrong on purpose. */
export interface BrokenOpener {
  /** What it does wrong, read after "an engine that". */
  readonly fault: string;
  readonly bench: OpenerBench;
  /** Every promise of the kit that it breaks, and no other. */
  readonly breaks: readonly string[];
}

/** The promises of the kit under a short name, as an opener breaks them. The test of the kit finds a wrong word in one. */
export const PROMISES = {
  KNOWS: "knows its files by their first bytes, a damaged one too",
  FOREIGN: "says no to a file that is not its own and to an empty one, and bears a short one",
  LARGE: "opens a large book without reading most of it, or refuses it before it reads it",
  CHAPTERS:
    "gives each chapter, the same however often it is asked for, and refuses one that is not there",
  PICTURES:
    "gives every picture that the cover or a chapter names, keeps none, and refuses any other name",
  LINKS: "leads every link of a chapter to a letter of the book, and refuses any other name",
  OUTLINE: "counts an outline that fits the chapters",
  DAMAGED: "answers a damaged file with a failure, and does not throw",
  UNREADABLE: "hands on the failure of a file that cannot be read, also while the book is open",
  APART: "keeps two open books apart",
  CLOSED: "refuses every call once it is closed, and can be closed twice",
} as const;
