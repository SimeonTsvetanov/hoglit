// "What shall I read now?": the hedgehog casts its line, and out of the sea comes one book for the time that the reader has.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { pickBooks, READING_TIMES, type ReadingTime } from "@app/core/library";
import { type ReactNode, useState } from "react";
import {
  closeScreen,
  FailureNote,
  type PartProps,
  Seeker,
  Sheet,
} from "../../../shell/layers/index.ts";
import { Button, Segments } from "../../../shell/look/index.ts";
import { fillText, useLanguage, useLaterWords, useWords } from "../../../shell/words/index.ts";
import { type ShelfBook, sortIntoShelves } from "../arrange-shelf.ts";
import { beginBook } from "../choose-shelf.ts";
import { type Lengths, useLengths } from "../lengths.ts";
import { openBook, useCanOpen } from "../open-book.ts";
import { planksWords } from "../planks-words.ts";
import type { ShelfView } from "../shelf-store.ts";
import { useCoverPicture } from "../use-cover-picture.ts";
import { useShelf } from "../use-shelf.ts";
import { writeAge } from "../write-age.ts";
import { writeLength } from "../write-length.ts";
import { BookCover } from "./book-cover.tsx";
import "./pick-book-sheet.css";

/** What the hedgehog says of a catch, one after the other. */
const CHEERS = ["pick.found.0", "pick.found.1", "pick.found.2", "pick.found.3"] as const;

/** Opens it once its texts, the shelf and the lengths of the books are there. */
export function PickBookSheet({ context }: PartProps): ReactNode {
  const words = useLaterWords(planksWords);
  const view = useShelf(context);
  const lengths = useLengths(context);
  if (words !== "there" || view.state === "reading" || lengths === undefined) return null;
  return <Opened books={offeredBooks(view)} {...{ context, lengths }} />;
}

/** All books but the finished ones, each shelf in its order. */
function offeredBooks(view: ShelfView): readonly ShelfBook[] {
  if (view.state !== "read") return [];
  const { toContinue, others } = view.shelf;
  const { wanted, started, new: fresh } = sortIntoShelves(others);
  // Who has waited longest comes first; on the shelf the newest book does.
  return [...wanted, ...fresh.toReversed(), ...started, ...(toContinue ? [toContinue] : [])];
}

/** What the reader reads for each time. */
const TIME_WORDS = {
  moment: "pick.moment",
  evening: "pick.evening",
  journey: "pick.journey",
} as const satisfies Record<ReadingTime, string>;

interface OpenedProps {
  readonly books: readonly ShelfBook[];
  readonly context: ModuleContext;
  readonly lengths: Lengths;
}

function Opened({ books, context, lengths }: OpenedProps): ReactNode {
  const say = useWords(planksWords);
  const [time, setTime] = useState<ReadingTime>("evening");
  const [casts, setCasts] = useState(0);
  const offered = pickBooks(
    books.map((book) => ({ ...book, seconds: lengths.get(book.id) })),
    time,
  );
  const book = offered[casts % Math.max(offered.length, 1)];
  const cheer = CHEERS[casts % CHEERS.length] ?? "pick.found.0";
  return (
    <Sheet title={say("pick.title")} isTall>
      <div className="library-picking">
        <div className="library-picking-words">
          <Seeker doing={book ? "found" : "nothing"} lookedFor={`${time} ${String(casts)}`} />
          <p key={casts} role="status">
            {say(book ? cheer : "pick.nothing")}
          </p>
        </div>
        <Segments
          label={say("pick.time")}
          choices={READING_TIMES.map((value) => ({ value, text: say(TIME_WORDS[value]) }))}
          chosen={time}
          onChoose={(chosen) => {
            setTime(chosen);
            setCasts(0);
          }}
        />
        {book && (
          <Catch key={`${book.id} ${String(casts)}`} book={book} context={context}>
            {offered.length > 1 && (
              <Button
                onClick={() => {
                  setCasts(casts + 1);
                }}
              >
                {say("pick.again")}
              </Button>
            )}
          </Catch>
        )}
      </div>
    </Sheet>
  );
}

interface CatchProps {
  readonly book: ShelfBook & { readonly seconds?: number | undefined };
  readonly context: ModuleContext;
  /** The way to another one. */
  readonly children: ReactNode;
}

/** One book on the line: it swings up out of the water. */
function Catch({ book, context, children }: CatchProps): ReactNode {
  const say = useWords(planksWords);
  const canOpen = useCanOpen()(book);
  const cover = useCoverPicture(book.cover, context);
  const [failure, setFailure] = useState<Failure>();
  const { title, authors, language, reading, isPaper = false } = book;
  const leave = (): void => {
    closeScreen("sheet.pick-book");
  };
  const begin = async (): Promise<void> => {
    if (!isPaper) {
      openBook(book, leave);
      return;
    }
    const refused = await beginBook(context, book);
    if (refused === undefined) leave();
    else setFailure(refused);
  };
  return (
    <>
      <div className="library-catch">
        <div className="library-catch-line" aria-hidden="true" />
        <div className="library-catch-cover" aria-hidden="true">
          <BookCover book={book} {...cover} />
        </div>
        <div className="library-catch-words">
          <h3 lang={language}>{title}</h3>
          {authors.length > 0 && <p>{authors.join(", ")}</p>}
          <CatchFacts book={book} />
        </div>
      </div>
      {failure && <FailureNote failure={failure} />}
      <div className="library-catch-ways">
        {(canOpen || isPaper) && (
          <Button kind="main" onClick={() => void begin()}>
            {say(reading.state === "started" ? "pick.continue" : "pick.start")}
          </Button>
        )}
        {children}
      </div>
    </>
  );
}

/** How long it takes, and how long it has waited. */
function CatchFacts({
  book: { reading, wish, addedAt, seconds },
}: Pick<CatchProps, "book">): ReactNode {
  const say = useWords(planksWords);
  const [language] = useLanguage();
  const [now] = useState(() => Date.now());
  const age = writeAge(wish?.since ?? addedAt, now, language);
  const waits =
    age === undefined ? say("pick.waitsToday") : fillText(say("pick.waits"), { time: age });
  const isStarted = reading.state === "started";
  return (
    <>
      {seconds !== undefined && (
        <p>
          {fillText(say(isStarted ? "length.left" : "length.about"), {
            time: writeLength(seconds, language),
          })}
        </p>
      )}
      <p>{isStarted ? say("pick.goOn") : waits}</p>
    </>
  );
}
