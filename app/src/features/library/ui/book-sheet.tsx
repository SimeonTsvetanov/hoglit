// The sheet of one book: what it is, how far it is read, and all that can be done with it.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { type ReactNode, useEffect, useState } from "react";
import {
  closeScreen,
  FailureNote,
  type PartProps,
  Sheet,
  useBookId,
} from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import { openBook, useCanOpen } from "../open-book.ts";
import { findReached, goToStart, movePlace, type ReachedPlace } from "../reading-state.ts";
import { useCoverPicture } from "../use-cover-picture.ts";
import { useShelfBook } from "../use-shelf.ts";
import { libraryWords } from "../words.ts";
import { BookCover } from "./book-cover.tsx";
import { BookRows } from "./book-rows.tsx";
import { BookState } from "./book-state.tsx";
import "./book-sheet.css";

/** Draws the sheet, or says that the book has gone: another window can have removed it. */
export function BookSheet({ context }: PartProps): ReactNode {
  const say = useWords(libraryWords);
  const book = useShelfBook(context, useBookId());
  if (book === "reading") return null; // for a moment, and a title that flashes by looks like a mistake
  if (book === undefined) {
    return (
      <Sheet title={say("more.missing")}>
        <p className="library-sheet-missing">{say("more.missingText")}</p>
      </Sheet>
    );
  }
  return (
    <Sheet title={book.title} isTall>
      <BookOnSheet book={book} context={context} />
    </Sheet>
  );
}

function BookOnSheet({
  book,
  context,
}: {
  readonly book: ShelfBook;
  readonly context: ModuleContext;
}): ReactNode {
  const say = useWords(libraryWords);
  const cover = useCoverPicture(book.cover, context);
  const canOpen = useCanOpen()(book);
  const reached = useReached(book, context);
  const [failure, setFailure] = useState<Failure>();
  const { authors, medium } = book;
  const open = (): void => {
    openBook(book, () => {
      closeScreen("sheet.book");
    });
  };
  const openAt = async (move: ReturnType<typeof goToStart>): Promise<void> => {
    setFailure(undefined);
    const moved = await move;
    if (moved.ok) open();
    else setFailure(moved.error);
  };
  return (
    <div className="library-sheet">
      <div className="library-sheet-book">
        <div className="library-sheet-cover" aria-hidden="true">
          <BookCover book={book} {...cover} />
        </div>
        <div className="library-sheet-words">
          {medium === "audio" && <p>{say("book.audiobook")}</p>}
          {authors.length > 0 && <p className="library-sheet-authors">{authors.join(", ")}</p>}
          <BookState {...book} />
        </div>
      </div>
      {failure && <FailureNote failure={failure} />}
      <BookRows
        book={book}
        canOpen={canOpen}
        reached={reached}
        context={context}
        onOpen={open}
        onStart={() => void openAt(goToStart(context, book))}
        onReturn={(place) => void openAt(movePlace(context, book, place.locator))}
        onFailure={setFailure}
      />
    </div>
  );
}

/** Looks in the sessions how far somebody has come in the book. `undefined` until that is known. */
function useReached(
  { id, reading }: ShelfBook,
  context: ModuleContext,
): ReachedPlace | "none" | undefined {
  const [reached, setReached] = useState<ReachedPlace | "none">();
  const isStarted = reading.state === "started";
  useEffect(() => {
    if (!isStarted) return;
    let isOver = false;
    void findReached(context, id).then((found) => {
      if (!isOver) setReached(found ?? "none");
    });
    return () => {
      isOver = true;
    };
  }, [context, id, isStarted]);
  return isStarted ? reached : undefined;
}
