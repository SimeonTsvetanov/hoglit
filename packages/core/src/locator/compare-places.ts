// The order of places in a book.
import type { Locator } from "../contracts/index.ts";

/**
 * Compares two places of one edition in reading order, for `sort`: negative when `a` comes first, 0 when both are the same
 * letter, or the same second of a recording.
 *
 * @remarks
 * Neither needs its chapter to be open, so nothing is looked up: the counts are compared as they were written. Two places
 * that were written with different counting rules, or before and after a change of the text, can therefore change sides when
 * they lie close together. Places of two editions have no order.
 */
export function comparePlaces(a: Locator, b: Locator): number {
  return (
    a.chapter - b.chapter ||
    (a.secondsBefore ?? 0) - (b.secondsBefore ?? 0) ||
    a.charactersBefore - b.charactersBefore
  );
}
