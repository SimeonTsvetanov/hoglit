// The reading screen: the page of a book, and nothing else but one quiet line. The bars come over it when they are asked for.
import type { Failure, ModuleContext } from "@app/core/contracts";
import type { Book } from "@app/core/library";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import {
  FailureNote,
  layersWords,
  openScreen,
  type PartProps,
  Screen,
  useBookId,
  useFrame,
  useSpread,
} from "../../../shell/layers/index.ts";
import { Button, paintedWith, type ShownColour } from "../../../shell/look/index.ts";
import { dropCover, openCover } from "../../../shell/motion/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { describePosition, type Position } from "../describe-position.ts";
import { useOpenPage } from "../open-page.ts";
import { useTapHint } from "../tap-hint.ts";
import { useBook } from "../use-book.ts";
import { useReading } from "../use-reading.ts";
import { useTurnKeys } from "../use-turn-keys.ts";
import { readerWords } from "../words.ts";
import { LowerBar, UpperBar } from "./bars.tsx";
import { QuietLine } from "./quiet-line.tsx";
import { TapBands } from "./tap-bands.tsx";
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
  const [hasBars, setHasBars] = useState(false);
  const { view, pageColour, box, turn, touch } = useReading(context, {
    bookId,
    spread: useSpread(),
    onTouch: (where) => {
      hint.hide();
      // Whoever turns a page at the edge goes on reading, so the bars leave with that too.
      setHasBars(where === "middle" && !hasBars);
    },
  });
  useTurnKeys(context, (way) => {
    hint.hide();
    setHasBars(false);
    turn(way);
  });
  const hint = useTapHint(context, view.state === "open");
  const book = useBook(context, bookId);
  const page = useOpenPage(bookId);
  useEffect(() => {
    if (view.state === "open") openCover();
    if (view.state === "failed") dropCover();
  }, [view.state]);
  if (view.state === "failed") return <NotOpened failure={view.failure} onTryAgain={onTryAgain} />;
  const isOpening = view.state === "opening";
  const position = page && describePosition(page.outline, page.shown, page.wordsPerMinute);
  return (
    <PageFrame
      isBusy={isOpening}
      book={book}
      pageColour={pageColour}
      position={position}
      hasBars={hasBars}
      onToggleBars={() => {
        touch();
        hint.hide();
        setHasBars(!hasBars);
      }}
      lowerBar={(leaveFor) => (
        <LowerBar
          outline={page?.outline}
          position={position}
          onTurn={turn}
          onOpen={(name) => {
            leaveFor();
            openScreen(name, { bookId });
          }}
        />
      )}
      note={!isOpening && view.failure && <FailureNote failure={view.failure} />}
    >
      <OpeningNote isOpening={isOpening} />
      {/* `data-book-pages`: the screen matrix cannot look into the book, so it asks that nothing lies over this. */}
      <div className="reader-pages" data-book-pages="" ref={box} />
      <TapBands isShown={hint.isShown} />
    </PageFrame>
  );
}

interface PageFrameProps {
  /** Whether the page is still on its way. */
  readonly isBusy: boolean;
  /** Names the screen, once it is known. */
  readonly book: Book | undefined;
  readonly pageColour: ShownColour;
  /** Missing until the first page is there. */
  readonly position: Position | undefined;
  readonly hasBars: boolean;
  readonly onToggleBars: () => void;
  /** Draws the bar below. It is given what hides the bars before a sheet comes, and leaves the focus where it can return. */
  readonly lowerBar: (leaveFor: () => void) => ReactNode;
  readonly note: ReactNode;
  readonly children: ReactNode;
}

/**
 * The frame of the page: like `Screen` of the shell, but its heading is only heard, and around the page stands nothing but the
 * quiet line. The bars lie over the page and take no room, so that no line of the text moves (S2).
 */
function PageFrame({
  isBusy,
  book,
  pageColour,
  position,
  hasBars,
  onToggleBars,
  lowerBar,
  note,
  children,
}: PageFrameProps): ReactNode {
  const say = useWords(readerWords);
  const titleId = useId();
  const line = useRef<HTMLButtonElement>(null);
  const { first, close } = useFrame<HTMLHeadingElement>(true);
  return (
    <section
      className="reader"
      ref={paintedWith(pageColour)}
      aria-labelledby={titleId}
      aria-busy={isBusy}
    >
      <h1 id={titleId} className="reader-heard" lang={book?.language} tabIndex={-1} ref={first}>
        {book?.title ?? say("title")}
      </h1>
      <div className="reader-middle">
        {hasBars && <UpperBar book={book} chapterTitle={position?.chapterTitle} onClose={close} />}
        {children}
        {hasBars &&
          lowerBar(() => {
            // The button that was pressed goes with the bar. When the sheet closes, the focus comes back to the line.
            line.current?.focus();
            onToggleBars();
          })}
      </div>
      {note}
      <QuietLine ref={line} position={position} hasBars={hasBars} onToggleBars={onToggleBars} />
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
