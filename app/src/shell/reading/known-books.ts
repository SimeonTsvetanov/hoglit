// The books that notes, words and the like belong to, for the lists that show them: what a book is called, and in which chapter a
// place lies.
import type { Locator, ModuleContext, Outline } from "@app/core/contracts";
import { BOOK, type Book, EDITION, hasFixedPages } from "@app/core/library";
import { findEntryAt, hasChapters } from "@app/core/sessions";
import { storagePort } from "@app/platform/storage";
import { useEffect, useState } from "react";

/** What a list knows of the books. */
export interface KnownBooks {
  readonly books: ReadonlyMap<string, Book>;
  /** By the id of the edition. */
  readonly outlines: ReadonlyMap<string, Outline | undefined>;
  /** The ids of the editions in which each chapter is one page. */
  readonly fixed: ReadonlySet<string>;
}

/** Reads them once. `undefined` until they are there; one that cannot be read is missing, and what belongs to it is shown without it. */
export function useKnownBooks({ bodyOf }: ModuleContext): KnownBooks | undefined {
  const [known, setKnown] = useState<KnownBooks>();
  useEffect(() => {
    let isOver = false;
    const storage = bodyOf(storagePort);
    void Promise.all([storage.list(BOOK), storage.list(EDITION)]).then(([books, editions]) => {
      if (isOver) return;
      const listed = editions.ok ? editions.value.records : [];
      setKnown({
        books: new Map(books.ok ? books.value.records.map((book) => [book.id, book]) : []),
        outlines: new Map(listed.map(({ id, outline }) => [id, outline])),
        fixed: new Set(listed.filter(hasFixedPages).map(({ id }) => id)),
      });
    });
    return () => {
      isOver = true;
    };
  }, [bodyOf]);
  return known;
}

/** Returns the title of the chapter around a place. `undefined` in a book without chapters, or without a title for it. */
export function chapterAt(
  editionId: string,
  place: Locator,
  { outlines }: KnownBooks,
): string | undefined {
  const outline = outlines.get(editionId);
  if (outline === undefined || !hasChapters(outline)) return undefined;
  const entry = findEntryAt(outline, place);
  const title = entry === undefined ? "" : (outline.contents[entry]?.title ?? "");
  return title === "" ? undefined : title;
}

/** Returns the number of the page at a place, from 1. `undefined` where a page is only as long as the letters are large. */
export function pageAt(
  editionId: string,
  { chapter }: Locator,
  { fixed }: KnownBooks,
): number | undefined {
  return fixed.has(editionId) ? chapter + 1 : undefined;
}
