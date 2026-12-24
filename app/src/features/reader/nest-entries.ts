// The contents of a book as a tree, from the flat list with depths that its outline holds.
import type { ContentsEntry } from "@app/core/contracts";

/** An entry with those that are nested inside it. */
export interface NestedEntry {
  readonly entry: ContentsEntry;
  /** Its place in the flat list. */
  readonly index: number;
  readonly children: readonly NestedEntry[];
}

/** Puts each entry into the nearest one before it that is less deep. A depth that the book leaves out makes no empty step. */
export function nestEntries(contents: readonly ContentsEntry[]): readonly NestedEntry[] {
  const top: Growing[] = [];
  /** The way from the top to the last entry. */
  let way: readonly Growing[] = [];
  for (const [index, entry] of contents.entries()) {
    const added: Growing = { entry, index, children: [] };
    const above = way.filter((one) => one.entry.depth < entry.depth);
    (above.at(-1)?.children ?? top).push(added);
    way = [...above, added];
  }
  return top;
}

interface Growing extends NestedEntry {
  readonly children: Growing[];
}
