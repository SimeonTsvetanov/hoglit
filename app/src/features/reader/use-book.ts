// What the shelf knows of the open book, for the component that names it.
import type { ModuleContext } from "@app/core/contracts";
import { type Book, BOOK } from "@app/core/library";
import { storagePort } from "@app/platform/storage";
import { useEffect, useState } from "react";

/** Reads the record of a book. `undefined` until it is there, and when it cannot be read: the book opens without it. */
export function useBook({ bodyOf }: ModuleContext, bookId: string | undefined): Book | undefined {
  const [book, setBook] = useState<Book>();
  useEffect(() => {
    if (bookId === undefined) return;
    let isLeft = false;
    void bodyOf(storagePort)
      .read(BOOK, bookId)
      .then((kept) => {
        if (!isLeft && kept.ok) setBook(kept.value);
      });
    return () => {
      isLeft = true;
    };
  }, [bodyOf, bookId]);
  return book;
}
