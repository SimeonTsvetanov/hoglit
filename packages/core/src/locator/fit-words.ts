// Compares words with a text in which some of them have changed: the edit distance of Levenshtein, in the form in which the
// words may begin and end anywhere in the text (Sellers, 1980).
import type { Locator } from "../contracts/index.ts";

/** One way to lay the words along a text, up to some letter of each. */
export interface Fit {
  /** How many letters had to be changed, added or left out so far. */
  readonly differences: number;
  /** The offset in the text at which the words before the place ended and those after it began. */
  readonly place: number;
}

/** What stands left of the first column: no way at all. */
const NONE: Fit = { differences: Infinity, place: Infinity };

/**
 * Returns the better of two ways. Of two equal ones it takes the earlier place: when the first word after a place was
 * replaced, its new letters then count as that word and not as something new in front of it.
 */
function better(a: Fit, b: Fit): Fit {
  if (a.differences !== b.differences) return a.differences < b.differences ? a : b;
  return a.place <= b.place ? a : b;
}

const withOneMore = ({ differences, place }: Fit): Fit => ({ differences: differences + 1, place });

/**
 * Lays one more letter of the words along the text. Column 5 of a row holds the best way that ends behind the fifth letter
 * of the text, wherever it began. Each column comes from three neighbours: the one above it, the one on its left and the
 * one between them. So the last row is enough to make the next.
 */
function layLetter(row: readonly Fit[], letter: string, text: string): readonly Fit[] {
  const next: Fit[] = [];
  for (const [column, above] of row.entries()) {
    const upperLeft = row[column - 1] ?? NONE;
    const both = text[column - 1] === letter ? upperLeft : withOneMore(upperLeft);
    const onlyWords = withOneMore(above);
    const onlyText = withOneMore(next[column - 1] ?? NONE);
    next.push(better(better(both, onlyWords), onlyText));
  }
  return next;
}

/** Lays words along the text, letter by letter, below a row that is already there. */
function layWords(row: readonly Fit[], words: string, text: string): readonly Fit[] {
  return words
    .split("")
    .reduce<readonly Fit[]>((last, letter) => layLetter(last, letter, text), row);
}

/**
 * Finds the way with the fewest differences to lay the words around a place along a text, and where the place is then.
 *
 * It takes a step for each letter of the words times each letter of the text: give it a few hundred letters, no chapter.
 */
export function fitWords(text: string, { before, after }: Locator["around"]): Fit {
  // The words may begin anywhere, so the letters of the text in front of them cost nothing.
  const start = Array.from({ length: text.length + 1 }, () => ({ differences: 0, place: 0 }));
  // Where the words before the place end, each way writes down that the place is there.
  const atPlace = layWords(start, before, text).map(({ differences }, column) => ({
    differences,
    place: column,
  }));
  return layWords(atPlace, after, text).reduce(better);
}
