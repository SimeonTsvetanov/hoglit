// The books that an import has just brought: they come into sight and light up once.
import { useEffect, useMemo } from "react";
import { isStill } from "../../shell/look/index.ts";
import type { ImportView } from "./book-import.ts";
import { describeOutcome } from "./import-outcome.ts";

const NONE: ReadonlySet<string> = new Set();

/**
 * Returns the ids of the books that light up now, and scrolls to the first of them. The focus stays where it is: a screen
 * reader hears the note.
 */
export function useNewBooks(view: ImportView): ReadonlySet<string> {
  const newBooks = useMemo(
    () => (view.state === "done" ? new Set(describeOutcome(view).addedIds) : NONE),
    [view],
  );
  useEffect(() => {
    const [first] = [...document.querySelectorAll<HTMLElement>("[data-book]")].filter(
      ({ dataset }) => newBooks.has(dataset["book"] ?? ""),
    );
    first?.scrollIntoView({ block: "nearest", behavior: isStill() ? "instant" : "smooth" });
  }, [newBooks]);
  return newBooks;
}
