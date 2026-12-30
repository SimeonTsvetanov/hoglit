// The shelf of the finished books: the last one shows its cover, and the others their spines.
import type { ReactNode } from "react";
import { useWords } from "../../../shell/words/index.ts";
import { libraryWords } from "../words.ts";
import { BookGrid, type BookGridProps } from "./book-grid.tsx";
import { GoalLine } from "./goal-line.tsx";
import { Plank, useAll } from "./plank.tsx";
import { placesOf } from "./shelf-place.tsx";
import { Spine } from "./spine.tsx";

/** So many books stand in the row. The way to the others is beside the name of the shelf. */
const MOST = 24;

/** Draws it, with how far the year is above the books. */
export function FinishedPlank({ books, ...given }: BookGridProps): ReactNode {
  const say = useWords(libraryWords);
  const { wayOn, isOpen } = useAll(books.length > 1);
  return (
    <Plank
      name="finished"
      title={say("plank.finished")}
      count={books.length}
      wayOn={wayOn}
      lead={<GoalLine context={given.context} asOf={books.length} />}
      all={isOpen ? <BookGrid books={books} {...given} /> : undefined}
    >
      {placesOf(books.slice(0, 1), given)}
      {books.slice(1, MOST).map((book) => (
        <Spine key={book.id} book={book} />
      ))}
    </Plank>
  );
}
