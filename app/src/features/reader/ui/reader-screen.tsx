// The reading screen: the page of a book, and nothing else but a quiet way out.
import type { Failure, ModuleContext } from "@app/core/contracts";
import type { Book } from "@app/core/library";
import { type ReactNode, useEffect, useId, useState } from "react";
import {
  FailureNote,
  layersWords,
  type PartProps,
  Screen,
  useBookId,
  useFrame,
} from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { useBook } from "../use-book.ts";
import { useReading } from "../use-reading.ts";
import { readerWords } from "../words.ts";
import "./reader-screen.css";

/** Opens the book that the screen was opened with, at the place where the reader was. */
export function ReaderScreen({ context }: PartProps): ReactNode {
  const bookId = useBookId();
  const [attempt, setAttempt] = useState(0);
  if (bookId === undefined) {
    throw new Error('The reading screen has no book: call openScreen("full.reader", { bookId }).');
  }
  return (
    <OneReading
      key={attempt}
      context={context}
      bookId={bookId}
      onTryAgain={() => {
        setAttempt(attempt + 1);
      }}
    />
  );
}

interface OneReadingProps {
  readonly context: ModuleContext;
  readonly bookId: string;
  readonly onTryAgain: () => void;
}

/** Shows one attempt to read the book: its page, or why it did not open. */
function OneReading({ context, bookId, onTryAgain }: OneReadingProps): ReactNode {
  const { view, box } = useReading(context, bookId);
  const book = useBook(context, bookId);
  if (view.state === "failed") return <NotOpened failure={view.failure} onTryAgain={onTryAgain} />;
  const isOpening = view.state === "opening";
  return (
    <PageFrame isBusy={isOpening} book={book}>
      <OpeningNote isOpening={isOpening} />
      {/* `data-book-pages`: the screen matrix cannot look into the book, so it asks that nothing lies over this. */}
      <div className="reader-pages" data-book-pages="" ref={box} />
      {!isOpening && view.failure && <FailureNote failure={view.failure} />}
    </PageFrame>
  );
}

interface PageFrameProps {
  /** Whether the page is still on its way. */
  readonly isBusy: boolean;
  /** Names the screen, once it is known. */
  readonly book: Book | undefined;
  readonly children: ReactNode;
}

/**
 * The frame of the page: like `Screen` of the shell, but its heading is only heard, and its way out is one quiet word on
 * the paper, below the page, where the thumb is.
 *
 * TODO(W1-34): the bars over the page, with the title of the book, and buttons that turn the page for a screen reader on a
 * phone, which cannot tap at the edge of a page.
 */
function PageFrame({ isBusy, book, children }: PageFrameProps): ReactNode {
  const say = useWords(readerWords);
  const sayInShell = useWords(layersWords);
  const titleId = useId();
  const { first, close } = useFrame<HTMLHeadingElement>(true);
  return (
    <section className="reader" aria-labelledby={titleId} aria-busy={isBusy}>
      <h1 id={titleId} className="reader-title" lang={book?.language} tabIndex={-1} ref={first}>
        {book?.title ?? say("title")}
      </h1>
      {children}
      <div className="reader-foot">
        <button type="button" className="reader-close" onClick={close}>
          {sayInShell("close")}
        </button>
      </div>
    </section>
  );
}

/** So long a book may take to open without a word: most are there before, and a word that flashes by looks like a mistake. */
const SILENT_MS = 1000;

/** Says that the book is on its way when it takes long. */
function OpeningNote({ isOpening }: { readonly isOpening: boolean }): ReactNode {
  const say = useWords(layersWords);
  const [isLate, setIsLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(setIsLate, SILENT_MS, true);
    return () => {
      clearTimeout(timer);
    };
  }, []);
  return (
    // There from the start, and empty: a screen reader only speaks of what changes in a place that it knows already.
    <p className="reader-opening" role="status">
      {isOpening && isLate && say("loading")}
    </p>
  );
}

interface NotOpenedProps {
  readonly failure: Failure;
  readonly onTryAgain: () => void;
}

/** Says why the book did not open. The frame has the way back to the shelf. */
function NotOpened({ failure, onTryAgain }: NotOpenedProps): ReactNode {
  const say = useWords(readerWords);
  const sayInShell = useWords(layersWords);
  return (
    <Screen title={say("notOpened")}>
      <FailureNote failure={failure}>
        <Button onClick={onTryAgain}>{sayInShell("tryAgain")}</Button>
      </FailureNote>
    </Screen>
  );
}
