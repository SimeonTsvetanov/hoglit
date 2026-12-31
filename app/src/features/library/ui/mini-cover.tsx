// A cover so small that it only helps to know the book: its title stands beside it.
import type { ModuleContext } from "@app/core/contracts";
import type { ReactNode } from "react";
import type { ShelfBook } from "../arrange-shelf.ts";
import { useCoverPicture } from "../use-cover-picture.ts";
import { BookCover } from "./book-cover.tsx";
import "./mini-cover.css";

interface MiniCoverProps {
  readonly book: ShelfBook;
  readonly context: ModuleContext;
}

/** Draws it. A screen reader passes over it. */
export function MiniCover({ book, context }: MiniCoverProps): ReactNode {
  const cover = useCoverPicture(book.cover, context);
  return (
    <span className="library-mini-cover" aria-hidden="true">
      <BookCover book={book} {...cover} />
    </span>
  );
}

/** So many covers can be told apart in a stack. */
const IN_A_STACK = 3;

/** The first books of a shelf, one behind the other. An empty shelf shows an empty place. */
export function CoverStack({
  books,
  context,
}: Pick<MiniCoverProps, "context"> & { readonly books: readonly ShelfBook[] }): ReactNode {
  return (
    <span className="library-cover-stack" aria-hidden="true">
      {books.slice(0, IN_A_STACK).map((book) => (
        <MiniCover key={book.id} book={book} context={context} />
      ))}
    </span>
  );
}
