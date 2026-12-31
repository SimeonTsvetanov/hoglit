// What stands on the shelf when there is a book: the one to continue, the search, and the shelves or what was found.
import type { Failure } from "@app/core/contracts";
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps } from "../../../shell/layers/index.ts";
import type { CanOpen } from "../open-book.ts";
import type { ShelfView } from "../shelf-store.ts";
import { useSearch } from "../use-search.ts";
import { BookGrid } from "./book-grid.tsx";
import { BookToContinue } from "./book-to-continue.tsx";
import { Planks } from "./planks.tsx";
import { ShelfSearchField } from "./shelf-search-field.tsx";

interface BooksOnShelfProps extends PartProps {
  readonly view: Extract<ShelfView, { readonly state: "read" }>;
  /** The cover that adds a book. Missing while no engine can open a file. */
  readonly add: ReactNode;
  readonly canOpen: CanOpen;
  readonly newBooks: ReadonlySet<string>;
}

/** Draws them, in the order in which a reader looks for a book. */
export function BooksOnShelf({
  view,
  context,
  add,
  canOpen,
  newBooks,
}: BooksOnShelfProps): ReactNode {
  const { hasField, typed, type, found } = useSearch(view);
  const [failure, setFailure] = useState<Failure>();
  const { toContinue, others, ownShelves } = view.shelf;
  return (
    <>
      {failure && <FailureNote failure={failure} />}
      {toContinue && found === undefined && (
        <BookToContinue
          key={toContinue.id}
          book={toContinue}
          context={context}
          canOpen={canOpen(toContinue)}
        />
      )}
      {/* Below the book that is being read, which comes first. While one types, that book makes room for what is found. */}
      {hasField && <ShelfSearchField typed={typed} onType={type} found={found?.length} />}
      {found === undefined ? (
        <Planks books={others} {...{ ownShelves, add, context, canOpen, newBooks }} />
      ) : (
        <BookGrid books={found} onFailure={setFailure} {...{ context, canOpen, newBooks }} />
      )}
    </>
  );
}
