// What the rest of the app learns of an open book: the recorder hears whatever the reader does, and `chapter.ended` and
// `book.finished` are sent when what-was-read.ts says so. `session.ended` comes from the recorder.
import type { ModuleContext, PagesShown } from "@app/core/contracts";
import { BOOK } from "@app/core/library";
import { hasChapters } from "@app/core/sessions";
import { storagePort } from "@app/platform/storage";
import { openBook } from "../../shell/recorder/index.ts";
import type { OpenedBook } from "./open-for-reading.ts";
import { hasReadChapter, hasReadToEnd, jumpTo, readFrom, turnPage } from "./what-was-read.ts";

/** The session of one open book. Nothing here waits, and nothing fails: reading goes on whatever the storage says. */
export interface BookSession {
  /** Something was touched, and the page stays. */
  readonly touch: () => void;
  /** A turn has led here, or to the page that was open, at either end of the book. */
  readonly turned: (shown: PagesShown) => void;
  /** The contents or a link have led here. */
  readonly jumped: (shown: PagesShown) => void;
  readonly hide: () => void;
  readonly show: () => void;
  /** Ends the session. Call it before the pages are closed. */
  readonly close: () => void;
}

/** Begins the session of a book whose first page is shown. */
export function recordSession(context: ModuleContext, { edition, pages }: OpenedBook): BookSession {
  const { id: editionId, bookId, outline } = edition;
  /** What the last move has shown. When a move is told, the pages themselves know only the page that has come. */
  let current = pages.shown();
  const session = openBook(context.contextOf("shell.recorder"), { editionId, from: current.place });
  let read = readFrom(current.place);
  /** Once is enough for as long as the book is open, however often its last page is turned back and read again. */
  let hasSentEnd = false;

  /**
   * Looks whether the book is read to its end, and sends it then.
   *
   * Also asked when the last page is left, hidden or closed: a book that opens there is read without a turn, and a larger
   * window can bring the end onto the page.
   *
   * @returns Whether it was sent now.
   */
  function lookForEnd({ isEnd }: PagesShown): boolean {
    if (hasSentEnd || !isEnd) return false;
    if (!hasReadToEnd(read, { outline, msOnPage: session.msOnPage() })) return false;
    hasSentEnd = true;
    if (outline !== undefined && hasChapters(outline)) context.send("chapter.ended", { editionId });
    void finishBook(context, bookId);
    return true;
  }

  return {
    touch: () => {
      session.tell({ kind: "touch" });
    },
    turned: (shown) => {
      lookForEnd(current);
      const before = read;
      const to = shown.place;
      read = turnPage(before, { from: current.place, to, outline, msOnPage: session.msOnPage() });
      current = shown;
      session.tell({ kind: "turn", to, outline });
      // One turn tells one end, however many short chapters it leaves, also when the last one ends with the book.
      if (lookForEnd(shown)) return;
      if (hasReadChapter(before, read, outline)) context.send("chapter.ended", { editionId });
    },
    jumped: (shown) => {
      lookForEnd(current);
      current = shown;
      read = jumpTo(shown.place);
      session.tell({ kind: "jump", to: shown.place });
    },
    hide: () => {
      lookForEnd(pages.shown());
      session.tell({ kind: "hide" });
    },
    show: () => {
      session.tell({ kind: "show" });
    },
    close: () => {
      lookForEnd(pages.shown());
      void session.close();
    },
  };
}

/**
 * Sends `book.finished`, unless the book is finished already: a book is finished once, however often it is read
 * (docs/adr/001-what-a-reader-keeps.md, "What stays when something is deleted").
 *
 * The record is read now and not when the book was opened, because another window may have finished it since. When it cannot
 * be read, the event is sent: a second fact changes no number, and one that is missing never comes back.
 */
async function finishBook({ bodyOf, send }: ModuleContext, bookId: string): Promise<void> {
  const book = await bodyOf(storagePort).read(BOOK, bookId);
  // A book without a record was deleted with the reading history.
  const isUnfinished = !book.ok || book.value?.isFinished === false;
  if (isUnfinished) send("book.finished", { bookId });
}
