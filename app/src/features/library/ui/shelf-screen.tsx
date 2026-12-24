// The shelf: the home screen of the app.
import { type ReactNode, useRef } from "react";
import { useCanImport } from "../../../shell/import/index.ts";
import {
  FailureNote,
  openScreen,
  type PartProps,
  Screen,
  useHasScreen,
} from "../../../shell/layers/index.ts";
import { Button, Water } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { ShelfView } from "../shelf-store.ts";
import { useCanOpen } from "../open-book.ts";
import { useBookImport } from "../use-book-import.ts";
import { useShelf } from "../use-shelf.ts";
import { useShowBook } from "../use-show-book.ts";
import { libraryWords } from "../words.ts";
import { BookGrid } from "./book-grid.tsx";
import { BookToContinue } from "./book-to-continue.tsx";
import { CompanionCorner } from "./companion-corner.tsx";
import { DropSign } from "./drop-sign.tsx";
import { ImportPanel } from "./import-panel.tsx";
import { RemovalNote } from "./removal-note.tsx";
import "./shelf-screen.css";

/** Shows the reader's books, and lets them add more while an engine can open one. */
export function ShelfScreen({ context }: PartProps): ReactNode {
  const say = useWords(libraryWords);
  const view = useShelf(context);
  const canImport = useCanImport();
  const canOpen = useCanOpen();
  // Settings can be missing in a build; a button that leads nowhere would be worse than none.
  const hasSettings = useHasScreen("main.settings");
  const hasContinue = canOpen && view.state === "read" && view.shelf.toContinue !== undefined;
  const foot = useRef<HTMLDivElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const focusAdd = (): void => add.current?.focus();
  const showBook = useShowBook();
  const { view: imported, isDropNear, pick, stop, close } = useBookImport(context, canImport, foot);
  return (
    <Screen title={say("shelf.title")} beside={<CompanionCorner />}>
      <Water>
        <div className="library-shelf">
          <Books view={view} context={context} canImport={canImport} canOpen={canOpen} />
        </div>
        <div className="library-foot" ref={foot}>
          <div className="library-news">
            <ImportPanel
              view={imported}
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
          </div>
          <div className="library-actions">
            {canImport && (
              // A screen has one main button, and to go on reading comes before adding.
              <Button ref={add} kind={hasContinue ? "plain" : "main"} onClick={pick}>
                {say("shelf.add")}
              </Button>
            )}
            {/* TODO(wave 1): the way to Settings moves to the page of the hedgehog. */}
            {hasSettings && (
              <Button
                onClick={() => {
                  openScreen("main.settings");
                }}
              >
                {say("shelf.settings")}
              </Button>
            )}
          </div>
        </div>
      </Water>
      <DropSign isShown={isDropNear} />
    </Screen>
  );
}

interface BooksProps extends PartProps {
  readonly view: ShelfView;
  readonly canImport: boolean;
  readonly canOpen: boolean;
}

function Books({ view, context, canImport, canOpen }: BooksProps): ReactNode {
  const say = useWords(libraryWords);
  // The storage answers within a moment, and "no books" would be untrue until then.
  if (view.state === "reading") return null;
  if (view.state === "unreadable") {
    return <p className="library-empty">{say("shelf.unreadable")}</p>;
  }
  const { shelf, failures } = view;
  const { toContinue, others } = shelf;
  return (
    <>
      {failures.map((failure) => (
        <FailureNote key={failure.code} failure={failure} />
      ))}
      {toContinue && (
        <BookToContinue key={toContinue.id} book={toContinue} context={context} canOpen={canOpen} />
      )}
      <BookGrid books={others} context={context} canOpen={canOpen} />
      {toContinue === undefined && others.length === 0 && <EmptyShelf canImport={canImport} />}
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
