// The contents of a book from the list that its first record names. The lines of one level stand together, and each names the one above
// it, so they are put into the order in which they are read.
import type { ContentsLine } from "@app/engines/books";
import type { Index, IndexLine } from "./read-index.ts";

/** The numbers of the values of a line. */
const TAG = { place: 1, title: 3, depth: 4, position: 6, above: 21 } as const;

/** Where a line leads: to a byte of the text in an old book, to a part and a byte of it in a new one. */
export interface LineGoal {
  readonly place: number | undefined;
  readonly part: number | undefined;
  readonly offset: number | undefined;
}

/**
 * Lists the contents as `engine.books` wants them.
 *
 * @param nameAddress - Makes the address that the links of this kind of book have.
 */
export function listContents(
  index: Index,
  nameAddress: (goal: LineGoal) => string | undefined,
): readonly ContentsLine<string>[] {
  const under = new Map<number | undefined, { line: IndexLine; number: number }[]>();
  for (const [number, line] of index.lines.entries()) {
    const above = (line.valueOf(TAG.depth) ?? 0) === 0 ? undefined : line.valueOf(TAG.above);
    under.set(above, [...(under.get(above) ?? []), { line, number }]);
  }
  const contents: ContentsLine<string>[] = [];
  const addUnder = (above: number | undefined, depth: number): void => {
    const lines = under.get(above) ?? [];
    under.delete(above); // so that a line above itself is no endless way
    for (const { line, number } of lines) {
      const address = nameAddress({
        place: line.valueOf(TAG.place),
        part: line.valueOf(TAG.position),
        offset: line.valueOf(TAG.position, 1),
      });
      const title = index.textAt(line.valueOf(TAG.title)).replaceAll(/\s+/g, " ").trim();
      contents.push({ title, depth, address });
      if (depth < DEEPEST) addUnder(number, depth + 1);
    }
  };
  addUnder(undefined, 0);
  return contents;
}

const DEEPEST = 20;
