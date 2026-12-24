// The record of one book, for a screen that is about that book.
import type { ModuleContext } from "@app/core/contracts";
import { type Book, BOOK } from "@app/core/library";
import { storagePort } from "@app/platform/storage";
import { useEffect, useState } from "react";

/** Returns the book; `undefined` when it is not on the shelf or cannot be read, and `"reading"` for the moment before. */
export function useKeptBook(
  { bodyOf }: ModuleContext,
  bookId: string | undefined,
): Book | "reading" | undefined {
  const [book, setBook] = useState<Book | "reading" | undefined>(
    bookId === undefined ? undefined : "reading",
  );
  useEffect(() => {
    if (bookId === undefined) return;
    let isOver = false;
    void bodyOf(storagePort)
      .read(BOOK, bookId)
      .then((kept) => {
        if (!isOver) setBook(kept.ok && kept.value?.isOnShelf ? kept.value : undefined);
      });
    return () => {
      isOver = true;
    };
  }, [bodyOf, bookId]);
  return book;
}
