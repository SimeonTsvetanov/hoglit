// The books that the notes belong to, for a component.
import type { ModuleContext } from "@app/core/contracts";
import { BOOK, EDITION } from "@app/core/library";
import { storagePort } from "@app/platform/storage";
import { useEffect, useState } from "react";
import type { KnownBooks } from "./noted-books.ts";

/** Reads them once. `undefined` until they are there; one that cannot be read is missing, and its notes are shown without it. */
export function useKnownBooks({ bodyOf }: ModuleContext): KnownBooks | undefined {
  const [known, setKnown] = useState<KnownBooks>();
  useEffect(() => {
    let isOver = false;
    const storage = bodyOf(storagePort);
    void Promise.all([storage.list(BOOK), storage.list(EDITION)]).then(([books, editions]) => {
      if (isOver) return;
      setKnown({
        books: new Map(books.ok ? books.value.records.map((book) => [book.id, book]) : []),
        outlines: new Map(
          editions.ok ? editions.value.records.map(({ id, outline }) => [id, outline]) : [],
        ),
      });
    });
    return () => {
      isOver = true;
    };
  }, [bodyOf]);
  return known;
}
