// The rows of the sheet of a book: one for each thing that a reader can do with it.
import type { Failure, ModuleContext } from "@app/core/contracts";
import type { ReactNode } from "react";
import { closeScreen, openScreen, useHasScreen } from "../../../shell/layers/index.ts";
import { Icon, type IconName } from "../../../shell/look/index.ts";
import { fillText, useSayPercent, useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import { markFinished, type ReachedPlace } from "../reading-state.ts";
import { libraryWords } from "../words.ts";
import { TURN } from "./drawings.ts";

interface BookRowsProps {
  readonly book: ShelfBook;
  readonly canOpen: boolean;
  /** The farthest place of a started book. `"none"`: nobody knows one. `undefined`: it is still looked for. */
  readonly reached: ReachedPlace | "none" | undefined;
  readonly context: ModuleContext;
  readonly onOpen: () => void;
  readonly onStart: () => void;
  readonly onReturn: (place: ReachedPlace) => void;
  /** Hears why something was not kept, and `undefined` when the next try begins. */
  readonly onFailure: (failure: Failure | undefined) => void;
}

/** Draws them. The one that takes the book away stands apart at the end, and asks first. */
export function BookRows({ book, canOpen, onFailure, context, ...ways }: BookRowsProps): ReactNode {
  const say = useWords(libraryWords);
  const { id, medium, reading } = book;
  const isHeard = medium === "audio";
  const canConvert = useHasScreen("sheet.convert");
  const isFinished = reading.state === "finished";
  const mark = async (): Promise<void> => {
    onFailure(undefined);
    onFailure(await markFinished(context, id, !isFinished));
  };
  const markKey = isFinished
    ? ({ text: "book.markUnfinished", audio: "book.markUnheard" } as const)
    : ({ text: "book.markFinished", audio: "book.markHeard" } as const);
  return (
    <>
      <div className="library-rows">
        {canOpen && <WaysIn book={book} {...ways} />}
        <Row icon={isFinished ? "unfinished" : "finished"} onClick={() => void mark()}>
          {say(markKey[isHeard ? "audio" : "text"])}
        </Row>
        {canOpen && canConvert && !isHeard && (
          <Row
            icon={TURN}
            onClick={() => {
              closeScreen("sheet.book");
              openScreen("sheet.convert", { bookId: id });
            }}
          >
            {say("book.convert")}
          </Row>
        )}
      </div>
      <div className="library-rows library-rows--danger">
        <Row
          icon="remove"
          onClick={() => {
            openScreen("alert.remove-book", { bookId: id });
          }}
        >
          {say("removal.open")}
        </Row>
      </div>
    </>
  );
}

/** The rows that open the book: where the reader was, at the beginning, and where they were before they went there. */
function WaysIn({
  book: { medium, reading },
  reached,
  onOpen,
  onStart,
  onReturn,
}: Pick<BookRowsProps, "book" | "reached" | "onOpen" | "onStart" | "onReturn">): ReactNode {
  const say = useWords(libraryWords);
  const sayPercent = useSayPercent();
  const isHeard = medium === "audio";
  const percent = reading.state === "started" ? reading.percent : undefined;
  const fill = (key: "book.placeStays" | "book.placeGoes" | "book.backTo", of: number): string =>
    fillText(say(key), { percent: sayPercent(of) });
  const farther = typeof reached === "object" && reached.isFarther ? reached : undefined;
  /** Says before the press whether the place of now can be found again. */
  const describePlace = (): string | undefined => {
    if (percent === undefined || reached === undefined) return undefined;
    // From the first per cent nobody is led back: at the beginning the book says 1 % too.
    if (reached === "none" || reached.percent === 1) return fill("book.placeGoes", percent);
    return fill("book.placeStays", reached.percent);
  };
  const newKey = isHeard ? "book.listen" : "book.read";
  return (
    <>
      <Row icon={isHeard ? "play" : "book"} isMain onClick={onOpen}>
        {say(reading.state === "started" ? "book.continue" : newKey)}
      </Row>
      {farther && (
        <Row
          icon="return"
          onClick={() => {
            onReturn(farther);
          }}
        >
          {fill("book.backTo", farther.percent)}
        </Row>
      )}
      {reading.state !== "new" && (
        <Row icon="start" note={describePlace()} onClick={onStart}>
          {say("book.fromStart")}
        </Row>
      )}
    </>
  );
}

interface RowProps {
  readonly icon: IconName;
  /** The first thing most readers want: its drawing has the colour of the look. */
  readonly isMain?: boolean;
  /** What follows from it, in a few words. */
  readonly note?: string | undefined;
  readonly onClick: () => void;
  readonly children: ReactNode;
}

function Row({ icon, isMain = false, note, onClick, children }: RowProps): ReactNode {
  return (
    <button type="button" className="library-row" onClick={onClick}>
      <span className={`library-row-icon${isMain ? " library-row-icon--main" : ""}`}>
        <Icon name={icon} />
      </span>
      <span className="library-row-words">
        {children}
        {note !== undefined && <span className="library-row-note">{note}</span>}
      </span>
    </button>
  );
}
