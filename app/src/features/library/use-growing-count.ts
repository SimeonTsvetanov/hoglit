// A long list that is built in small steps.
import { startTransition, useEffect, useState } from "react";

/**
 * How many books are built at once: more than the largest window shows. 500 in one go would hold the app up for over a second
 * on a phone (docs/adr/003-where-the-files-of-books-lie.md).
 */
const STEP = 24;

/** Returns how many things of a list to draw now. It grows by itself until all are there, and lets taps in between. */
export function useGrowingCount(total: number): number {
  const [count, setCount] = useState(STEP);
  // The list has become much shorter, as when the reader looks for a book. When it is long again, it grows in steps again.
  if (count >= total + STEP && count > STEP) setCount(Math.max(STEP, total));
  useEffect(() => {
    if (count >= total) return;
    const timer = setTimeout(() => {
      startTransition(() => {
        setCount(count + STEP);
      });
    });
    return () => {
      clearTimeout(timer);
    };
  }, [count, total]);
  return Math.min(count, total);
}
