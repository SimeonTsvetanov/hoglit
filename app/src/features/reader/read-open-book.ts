// A book whose first page is shown, until it is closed: each move of the reader turns the page, is told to the session, and
// moves the kept place.
import type {
  Failure,
  Locator,
  ModuleContext,
  PagesShown,
  Result,
  TurnWay,
} from "@app/core/contracts";
import { createPlaceKeeper } from "./keep-place.ts";
import type { OpenedBook } from "./open-for-reading.ts";
import { recordSession } from "./record-session.ts";

/** What a reader can do with an open book. */
export interface OpenReading {
  readonly turn: (way: TurnWay) => Promise<void>;
  /** Goes to a place that the contents or a link name. What lies between was not read. */
  readonly jump: (to: Locator) => Promise<void>;
  /** Something was touched, and the page stays. */
  readonly touch: () => void;
  /** The page is not in front any more, and may end without a word: keeps the place, and no time counts until `show`. */
  readonly hide: () => void;
  readonly show: () => void;
  readonly close: () => void;
}

/**
 * Begins to read an opened book.
 *
 * @param onMoved - Hears after each move why it failed or why its place could not be kept, or `undefined`. The book stays
 * open.
 */
export function readOpenBook(
  context: ModuleContext,
  book: OpenedBook,
  onMoved: (failure: Failure | undefined) => void,
): OpenReading {
  const { edition, pages } = book;
  const session = recordSession(context, book);
  let isClosed = false;
  const keep = createPlaceKeeper(context, {
    editionId: edition.id,
    from: pages.shown().place,
    onKept: onMoved,
  });

  async function move(
    moving: Promise<Result<PagesShown>>,
    tell: (shown: PagesShown) => void,
  ): Promise<void> {
    const moved = await moving;
    if (isClosed) return;
    if (!moved.ok) {
      session.touch();
      onMoved(moved.error);
      return;
    }
    tell(moved.value);
    await keep(moved.value.place);
  }

  /** Tries again to keep a place that the storage has refused. */
  const keepPlace = (): void => {
    void keep(pages.shown().place);
  };
  return {
    turn: (way) => move(pages.turn(way), session.turned),
    jump: (to) => move(pages.goTo(to), session.jumped),
    touch: session.touch,
    hide: () => {
      keepPlace();
      session.hide();
    },
    show: () => {
      keepPlace(); // the reader may have made room in the meantime
      session.show();
    },
    close: () => {
      isClosed = true;
      keepPlace();
      session.close();
      book.close();
    },
  };
}
