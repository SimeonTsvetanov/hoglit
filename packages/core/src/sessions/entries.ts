// The entries of the contents beside the text: in which one a place lies, and how long each is.
import type { ContentsEntry, Locator, Outline } from "../contracts/index.ts";
import { comparePoints } from "./chapters.ts";
import { measureBefore, measureBook, pointOf } from "./text-length.ts";

/**
 * Finds the entry of the contents in which a place lies: the last one that begins before it, or with it. Of several that begin
 * at one letter it is the last in the list, because that one is nested deepest.
 *
 * @returns Its index in `contents`. `undefined` before the first entry, as on a cover, and when nobody can know.
 */
export function findEntryAt(outline: Outline, place: Locator): number | undefined {
  const point = pointOf(outline, place);
  if (point === undefined) return undefined;
  return outline.contents.reduce<number | undefined>((best, entry, index) => {
    if (comparePoints(entry, point) > 0) return best;
    const known = best === undefined ? undefined : outline.contents[best];
    return known === undefined || comparePoints(entry, known) >= 0 ? index : best;
  }, undefined);
}

/**
 * Counts the words of each entry, with those nested inside it: up to the next entry that is no deeper, or to the end of the
 * book.
 *
 * @returns One number for each entry, in the order of `contents`.
 */
export function measureEntries(outline: Outline): readonly number[] {
  const { contents } = outline;
  const whole = measureBook(outline).words;
  const starts = contents.map((entry) => measureBefore(outline, entry).words);
  const endsAt = (entry: ContentsEntry, index: number): number => {
    const next = contents.findIndex(
      (other, place) =>
        place > index && other.depth <= entry.depth && comparePoints(other, entry) > 0,
    );
    return starts[next] ?? whole; // none is -1, which no list has
  };
  return contents.map((entry, index) => Math.max(0, endsAt(entry, index) - (starts[index] ?? 0)));
}
