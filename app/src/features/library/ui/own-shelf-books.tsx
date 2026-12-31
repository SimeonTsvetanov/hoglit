// The books of one shelf below each other. One that was taken out stays in its place until the sheet closes, and can go back.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { type ReactNode, useState } from "react";
import { closeScreen, openScreen } from "../../../shell/layers/index.ts";
import { IconButton } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import type { FilledShelf, ShelfBook } from "../arrange-shelf.ts";
import { openBook, useCanOpen } from "../open-book.ts";
import { putOnOwnShelf, takeFromOwnShelf } from "../own-shelves.ts";
import { planksWords } from "../planks-words.ts";
import { useGrowingCount } from "../use-growing-count.ts";
import { useSayState } from "./book-state.tsx";
import { MiniCover } from "./mini-cover.tsx";
import "./choice-row.css";
import "./own-shelves.css";

interface OwnShelfBooksProps {
  readonly shelf: FilledShelf;
  readonly context: ModuleContext;
  readonly onFailure: (failure: Failure | undefined) => void;
}

/**
 * Returns all lines: the books of the shelf, and those that stood there when the reader last took one out, each in its place.
 * What has come since stands in front.
 */
function linesOf(books: readonly ShelfBook[], seen: readonly ShelfBook[]): readonly ShelfBook[] {
  const here = new Map(books.map((book) => [book.id, book]));
  const seenIds = new Set(seen.map(({ id }) => id));
  return [
    ...books.filter(({ id }) => !seenIds.has(id)),
    ...seen.map((book) => here.get(book.id) ?? book),
  ];
}

/** Draws them, or says that the shelf is empty. */
export function OwnShelfBooks({ shelf, context, onFailure }: OwnShelfBooksProps): ReactNode {
  const say = useWords(planksWords);
  const [seen, setSeen] = useState<readonly ShelfBook[]>([]);
  const here = new Set(shelf.books.map(({ id }) => id));
  const lines = linesOf(shelf.books, seen);
  const count = useGrowingCount(lines.length);
  const take = async (book: ShelfBook): Promise<void> => {
    setSeen(lines);
    onFailure(await takeFromOwnShelf(context, shelf.id, book.id));
  };
  const putBack = async (book: ShelfBook): Promise<void> => {
    const before = lines.slice(0, lines.indexOf(book)).filter(({ id }) => here.has(id));
    onFailure(await putOnOwnShelf(context, shelf.id, book.id, before.length));
  };
  if (lines.length === 0) return <p>{say("own.emptyText")}</p>;
  return (
    <ul className="library-choices">
      {lines.slice(0, count).map((book) => (
        <BookLine
          key={book.id}
          book={book}
          context={context}
          isTaken={!here.has(book.id)}
          onTake={() => void take(book)}
          onPutBack={() => void putBack(book)}
        />
      ))}
    </ul>
  );
}

interface BookLineProps {
  readonly book: ShelfBook;
  readonly context: ModuleContext;
  readonly isTaken: boolean;
  readonly onTake: () => void;
  readonly onPutBack: () => void;
}

/** One book: a touch opens it, and the button at the end takes it out or puts it back. */
function BookLine({ book, context, isTaken, onTake, onPutBack }: BookLineProps): ReactNode {
  const say = useWords(planksWords);
  const sayState = useSayState();
  const canOpen = useCanOpen()(book);
  const { id, title, authors, language } = book;
  return (
    <li className="library-own-line" data-taken={isTaken}>
      <button
        type="button"
        className="library-own-book"
        onClick={() => {
          if (!canOpen) {
            openScreen("sheet.book", { bookId: id });
            return;
          }
          openBook(book, () => {
            closeScreen("sheet.own-shelf");
          });
        }}
      >
        <MiniCover book={book} context={context} />
        <span className="library-choice-words">
          <span lang={language}>{title}</span>
          <small>{isTaken ? say("own.takenOut") : [...authors, sayState(book)].join(" · ")}</small>
        </span>
      </button>
      {/* One button that changes, so that it keeps the focus. */}
      <IconButton
        icon={isTaken ? "return" : "close"}
        isBare
        label={fillText(say(isTaken ? "own.putBack" : "own.take"), { title })}
        onClick={isTaken ? onPutBack : onTake}
      />
    </li>
  );
}
