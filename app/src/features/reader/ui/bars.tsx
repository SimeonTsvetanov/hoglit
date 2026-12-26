// The two bars that a tap in the middle of the page shows. They are as high as the empty margin above and below the text, so
// they lie on no line of it.
import type { TurnWay } from "@app/core/contracts";
import type { Book } from "@app/core/library";
import type { ReactNode } from "react";
import { CloseButton, SlotParts } from "../../../shell/layers/index.ts";
import { IconButton } from "../../../shell/look/index.ts";
import { type OpenBook } from "../../../shell/reading/index.ts";
import { fillText, useSayPercent, useWords } from "../../../shell/words/index.ts";
import { readerWords } from "../words.ts";
import { BookLine } from "./book-line.tsx";
import "./bars.css";

interface UpperBarProps {
  readonly book: Book | undefined;
  readonly chapterTitle: string | undefined;
  /** Opens the sheet with everything else that can be done with the book. */
  readonly onMore: () => void;
  readonly onClose: () => void;
}

/** Draws the bar above: what is being read, and the way out. */
export function UpperBar({ book, chapterTitle = "", onMore, onClose }: UpperBarProps): ReactNode {
  const say = useWords(readerWords);
  // The title page of a book mostly has the name of the book.
  const hasChapter = chapterTitle !== "" && !isSameName(chapterTitle, book?.title);
  return (
    <div className="reader-bar reader-bar--upper">
      <div className="reader-bar-names" lang={book?.language}>
        {/* The heading of the screen has said it already. */}
        <p className="reader-bar-title" aria-hidden="true">
          {book?.title}
        </p>
        {hasChapter && <p className="reader-bar-chapter">{chapterTitle}</p>}
      </div>
      <SlotParts slot="reader.button" />
      <IconButton icon="more" label={say("more")} onClick={onMore} />
      <CloseButton onClick={onClose} />
    </div>
  );
}

/** Compares two names as a reader does, for whom a straight and a curly quotation mark are one. */
function isSameName(one: string, other = ""): boolean {
  const plain = (name: string): string =>
    name
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
      .toLowerCase();
  return plain(one) === plain(other);
}

interface LowerBarProps {
  readonly page: OpenBook | undefined;
  readonly percent: number | undefined;
  readonly onTurn: (way: TurnWay) => void;
}

/**
 * Draws the bar below: the book as a line, and at its ends two buttons that turn the page for whoever cannot tap at its edge.
 * The sheets open from the quiet line below it (quiet-line.tsx).
 */
export function LowerBar({ page, percent, onTurn }: LowerBarProps): ReactNode {
  const say = useWords(readerWords);
  const sayPercent = useSayPercent();
  const { number, count } = page?.shown.page ?? {};
  const heardPage = number && fillText(say("page"), { page: String(number), count: String(count) });
  return (
    <div className="reader-bar reader-bar--lower">
      <IconButton
        icon="back"
        label={say("previousPage")}
        onClick={() => {
          onTurn("back");
        }}
      />
      {page?.outline !== undefined && percent !== undefined && (
        <BookLine page={page} outline={page.outline} percent={percent} />
      )}
      <IconButton
        icon="onward"
        label={say("nextPage")}
        onClick={() => {
          onTurn("forward");
        }}
      />
      {/* A screen reader hears that a button has turned the page. */}
      <p className="reader-heard" role="status">
        {percent !== undefined && (heardPage ?? sayPercent(percent))}
      </p>
    </div>
  );
}
