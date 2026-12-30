// The shelf: the home screen of the app.
import { lazy, type ReactNode, type Ref, Suspense, useRef } from "react";
import { useCanImport } from "../../../shell/import/index.ts";
import {
  FailureNote,
  openScreen,
  type PartProps,
  Screen,
  useHasScreen,
} from "../../../shell/layers/index.ts";
import { Button, IconButton, Water } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { ShelfView } from "../shelf-store.ts";
import { findBook } from "../arrange-shelf.ts";
import { type CanOpen, useCanOpen } from "../open-book.ts";
import { useFinishedNow } from "../finished-now.ts";
import { useBringing } from "../use-bringing.ts";
import { usePuttingBack, useRecordingsTold } from "../use-putting-back.ts";
import { useBookImport } from "../use-book-import.ts";
import { useNewBooks } from "../use-new-books.ts";
import { useShelf } from "../use-shelf.ts";
import { useShowBook } from "../use-show-book.ts";
import { libraryWords } from "../words.ts";
import { AddTile } from "./add-tile.tsx";
import { CompanionCorner, useHasCompanion } from "./companion-corner.tsx";
import { DropSign } from "./drop-sign.tsx";
import { ImportPanel } from "./import-panel.tsx";
import { RemovalPlace } from "./removal-place.tsx";
import { ShelfNews } from "./shelf-news.tsx";
import "./shelf-screen.css";
import "./wide-shelf.css";

/** Comes when there is a book: the first visit, which has none, does without it. */
const BooksOnShelf = lazy(() =>
  import("./books-on-shelf.tsx").then((file) => ({ default: file.BooksOnShelf })),
);

/** Shows the reader's books, and lets them add more while an engine can open one. */
export function ShelfScreen({ context }: PartProps): ReactNode {
  const say = useWords(libraryWords);
  const view = useShelf(context);
  const canImport = useCanImport();
  const canOpen = useCanOpen();
  const foot = useRef<HTMLDivElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  // Without scrolling: who closes a note far down on the shelf stays there. While a search hides the empty book, the menu has it.
  const focusAdd = (): void => (add.current ?? menu.current)?.focus({ preventScroll: true });
  const showBook = useShowBook();
  const hasCompanion = useHasCompanion();
  const { view: imported, isDropNear, pick, stop, close } = useBookImport(context, canImport, foot);
  useBringing();
  useFinishedNow();
  usePuttingBack(foot);
  useRecordingsTold(view);
  const newBooks = useNewBooks(imported);
  return (
    <Screen
      title={say("shelf.title")}
      isTitleSeen={!hasCompanion} // its name is what one reads there
      isWide
      beside={<ShelfCorner menu={menu} />}
    >
      <Water>
        <div className="library-shelf">
          <Books
            {...{ view, context, canOpen, newBooks }}
            add={canImport ? <AddTile ref={add} onPick={pick} /> : undefined}
          />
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
            <RemovalPlace onUndo={showBook} onFocusLost={focusAdd} />
            <ShelfNews />
          </div>
        </div>
      </Water>
      <DropSign isShown={isDropNear} />
    </Screen>
  );
}

/** Draws the hedgehog, and at the end of the line the way to every other screen. */
function ShelfCorner({ menu }: { readonly menu: Ref<HTMLButtonElement> }): ReactNode {
  const say = useWords(libraryWords);
  return (
    <>
      <CompanionCorner slot="shelf.companion" />
      <IconButton
        ref={menu}
        icon="more"
        label={say("shelf.menu")}
        isBare
        onClick={() => {
          openScreen("sheet.menu");
        }}
      />
    </>
  );
}

const titleOn = (view: ShelfView, bookId: string): string | undefined =>
  view.state === "read" ? findBook(view.shelf, bookId)?.title : undefined;

interface BooksProps extends PartProps {
  readonly view: ShelfView;
  /** The cover that adds a book. Missing while no engine can open a file. */
  readonly add: ReactNode;
  readonly canOpen: CanOpen;
  readonly newBooks: ReadonlySet<string>;
}

function Books({ view, add, ...given }: BooksProps): ReactNode {
  const say = useWords(libraryWords);
  // The storage answers within a moment, and "no books" would be untrue until then.
  if (view.state === "reading") return null;
  if (view.state === "unreadable") {
    return <p className="library-empty">{say("shelf.unreadable")}</p>;
  }
  const { toContinue, others } = view.shelf;
  return (
    <>
      {view.failures.map((failure) => (
        <FailureNote key={failure.code} failure={failure} />
      ))}
      {toContinue === undefined && others.length === 0 ? (
        <EmptyShelf add={add} />
      ) : (
        <Suspense>
          <BooksOnShelf {...{ view, add }} {...given} />
        </Suspense>
      )}
    </>
  );
}

function EmptyShelf({ add }: Pick<BooksProps, "add">): ReactNode {
  const say = useWords(libraryWords);
  const hasFree = useHasScreen("main.free-books");
  return (
    <>
      {add !== undefined && <div className="library-add-alone">{add}</div>}
      <div className="library-empty-words">
        <p className="library-empty">{say("shelf.empty")}</p>
        {add !== undefined && <p className="library-invite">{say("shelf.invite")}</p>}
        {add !== undefined && hasFree && (
          <div className="library-free">
            <Button
              onClick={() => {
                openScreen("main.free-books");
              }}
            >
              {say("shelf.free")}
            </Button>
          </div>
        )}
      </div>
    </>
  );
}
