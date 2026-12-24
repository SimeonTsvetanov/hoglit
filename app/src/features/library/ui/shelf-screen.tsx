// The shelf: the home screen of the app.
import { type ReactNode, useRef } from "react";
import { useCanImport } from "../../../shell/import/index.ts";
import { FailureNote, openScreen, type PartProps, Screen } from "../../../shell/layers/index.ts";
import { Button, Icon, IconButton, Water } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { ShelfView } from "../shelf-store.ts";
import { findBook } from "../arrange-shelf.ts";
import { type CanOpen, useCanOpen } from "../open-book.ts";
import { useBookImport } from "../use-book-import.ts";
import { useNewBooks } from "../use-new-books.ts";
import { useSearch } from "../use-search.ts";
import { useShelf } from "../use-shelf.ts";
import { useShowBook } from "../use-show-book.ts";
import { libraryWords } from "../words.ts";
import { BookGrid } from "./book-grid.tsx";
import { BookToContinue } from "./book-to-continue.tsx";
import { CompanionCorner } from "./companion-corner.tsx";
import { DropSign } from "./drop-sign.tsx";
import { ImportPanel } from "./import-panel.tsx";
import { SearchField } from "./search-field.tsx";
import { RemovalNote } from "./removal-note.tsx";
import { ShelfNews } from "./shelf-news.tsx";
import "./shelf-screen.css";

/** Shows the reader's books, and lets them add more while an engine can open one. */
export function ShelfScreen({ context }: PartProps): ReactNode {
  const say = useWords(libraryWords);
  const view = useShelf(context);
  const canImport = useCanImport();
  const canOpen = useCanOpen();
  const toContinue = view.state === "read" ? view.shelf.toContinue : undefined;
  const hasContinue = toContinue !== undefined && canOpen(toContinue);
  const foot = useRef<HTMLDivElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const focusAdd = (): void => add.current?.focus();
  const showBook = useShowBook();
  const { view: imported, isDropNear, pick, stop, close } = useBookImport(context, canImport, foot);
  const newBooks = useNewBooks(imported);
  return (
    <Screen title={say("shelf.title")} beside={<CompanionCorner slot="shelf.companion" />}>
      <Water>
        <div className="library-shelf">
          <Books {...{ view, context, canImport, canOpen, newBooks }} />
        </div>
        <div className="library-foot" ref={foot}>
          <div className="library-news">
            <ImportPanel
              view={imported}
              titleOf={(bookId) => titleOn(view, bookId)}
              onStop={stop}
              onClose={() => {
                close();
                focusAdd();
              }}
              onShow={(bookId) => {
                close(); // or the answers would lie over the book
                showBook(bookId);
              }}
              onLeave={close}
            />
            <RemovalNote onUndo={showBook} onFocusLost={focusAdd} />
            <ShelfNews />
          </div>
          <div className="library-actions">
            {canImport && (
              // A screen has one main button, and to go on reading comes before adding.
              <Button ref={add} kind={hasContinue ? "plain" : "main"} onClick={pick}>
                <Icon name="add" />
                {say("shelf.add")}
              </Button>
            )}
            <IconButton
              icon="menu"
              label={say("shelf.menu")}
              isLarge
              onClick={() => {
                openScreen("sheet.menu");
              }}
            />
          </div>
        </div>
      </Water>
      <DropSign isShown={isDropNear} />
    </Screen>
  );
}

const titleOn = (view: ShelfView, bookId: string): string | undefined =>
  view.state === "read" ? findBook(view.shelf, bookId)?.title : undefined;

interface BooksProps extends PartProps {
  readonly view: ShelfView;
  readonly canImport: boolean;
  readonly canOpen: CanOpen;
  readonly newBooks: ReadonlySet<string>;
}

function Books({ view, context, canImport, canOpen, newBooks }: BooksProps): ReactNode {
  const say = useWords(libraryWords);
  const search = useSearch(view);
  // The storage answers within a moment, and "no books" would be untrue until then.
  if (view.state === "reading") return null;
  if (view.state === "unreadable") {
    return <p className="library-empty">{say("shelf.unreadable")}</p>;
  }
  const { shelf, failures } = view;
  const { hasField, typed, type, found } = search;
  const { toContinue, others } = shelf;
  const isEmpty = toContinue === undefined && others.length === 0;
  return (
    <>
      {failures.map((failure) => (
        <FailureNote key={failure.code} failure={failure} />
      ))}
      {hasField && <SearchField typed={typed} onType={type} found={found?.length} />}
      {toContinue && found === undefined && (
        <BookToContinue
          key={toContinue.id}
          book={toContinue}
          context={context}
          canOpen={canOpen(toContinue)}
        />
      )}
      <BookGrid books={found ?? others} {...{ context, canOpen, newBooks }} />
      {isEmpty && found === undefined && <EmptyShelf canImport={canImport} />}
    </>
  );
}

function EmptyShelf({ canImport }: Pick<BooksProps, "canImport">): ReactNode {
  const say = useWords(libraryWords);
  return (
    <>
      <div className="library-empty-covers" aria-hidden="true">
        <span className="library-empty-cover" />
        <span className="library-empty-cover" />
        <span className="library-empty-cover" />
      </div>
      <div className="library-empty-words">
        <p className="library-empty">{say("shelf.empty")}</p>
        {canImport && <p className="library-invite">{say("shelf.invite")}</p>}
      </div>
    </>
  );
}
