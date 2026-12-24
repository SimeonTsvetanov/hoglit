// One book from the moment its screen opens until it closes: opening it, turning its pages, keeping the place. It knows no
// React; use-reading.ts joins it to the screen.
import type { Failure, ModuleContext, PageDress, TurnWay } from "@app/core/contracts";
import { LONGEST_PAUSE_MS } from "../../shell/layers/index.ts";
import { chooseTurn } from "./choose-turn.ts";
import { createPlaceKeeper } from "./keep-place.ts";
import { type OpenedBook, openForReading } from "./open-for-reading.ts";

/** What the screen shows of it. */
export type ReadingView =
  | { readonly state: "opening" }
  /** It did not open. */
  | { readonly state: "failed"; readonly failure: Failure }
  /** It can be read. The failure of the last turn, or of keeping the place, does not close it. */
  | { readonly state: "open"; readonly failure: Failure | undefined };

/** Without a failure always this one, so that a turn draws nothing anew but the page. */
const OPEN: ReadingView = { state: "open", failure: undefined };

/** What a reading needs. */
interface ReadingOptions {
  readonly bookId: string;
  /** The element that the pages fill. */
  readonly host: HTMLElement;
  readonly dress: PageDress;
  /** Hears of each new view, until the reading is closed. The first is `"opening"`, and it is not told. */
  readonly onView: (view: ReadingView) => void;
}

/** A book that is being read. */
export interface Reading {
  /** Keeps the place now, if the storage has refused it before. */
  readonly keepPlace: () => void;
  /** Closes the book, also one that is still opening. */
  readonly close: () => void;
}

/**
 * Begins to read a book.
 *
 * TODO(W1-29): begin the session with `openBook` of `shell.recorder` where the book has opened, tell it of each turn with
 * `edition.outline`, and send `chapter.ended` and `book.finished`.
 */
export function startReading(
  context: ModuleContext,
  { bookId, host, dress, onView }: ReadingOptions,
): Reading {
  const openedAt = performance.now();
  let book: OpenedBook | undefined;
  let keep: ReturnType<typeof createPlaceKeeper> | undefined;
  let isClosed = false;

  const show = (view: ReadingView): void => {
    if (!isClosed) onView(view);
  };

  const onTap = (across: number): void => {
    // The second tap of a double tap on the cover was not meant for the page, and the shell cannot hear it (double-tap.ts).
    if (performance.now() - openedAt < LONGEST_PAUSE_MS) return;
    const way = chooseTurn(across);
    if (way === undefined || book === undefined) return;
    turn(book, way).catch((cause: unknown) => {
      show({ state: "open", failure: reportMistake("A page did not turn", cause) });
    });
  };

  async function turn({ pages }: OpenedBook, way: TurnWay): Promise<void> {
    const turned = await pages.turn(way);
    if (!turned.ok) show({ state: "open", failure: turned.error });
    else if (!isClosed) await keep?.(turned.value.place);
  }

  async function open(): Promise<void> {
    const opened = await openForReading(context, bookId, { host, dress, onTap });
    if (!opened.ok) {
      show({ state: "failed", failure: opened.error });
      return;
    }
    if (isClosed) {
      opened.value.close();
      return;
    }
    book = opened.value;
    keep = createPlaceKeeper(context, {
      editionId: book.edition.id,
      from: book.pages.shown().place,
      onKept: (failure) => {
        show(failure === undefined ? OPEN : { state: "open", failure });
      },
    });
    show(OPEN);
  }

  open().catch((cause: unknown) => {
    show({ state: "failed", failure: reportMistake("A book did not open", cause) });
  });

  const keepPlace = (): void => {
    if (book !== undefined) void keep?.(book.pages.shown().place);
  };
  return {
    keepPlace,
    close: () => {
      isClosed = true;
      keepPlace();
      book?.close();
    },
  };
}

/** Writes a mistake of ours into the console, and returns what the reader is told of it. */
function reportMistake(what: string, cause: unknown): Failure {
  console.error(
    `${what} because of a mistake of ours. The reader sees a note and can try again. The cause follows.`,
    cause,
  );
  return { code: "PART_NOT_SHOWN", cause };
}
