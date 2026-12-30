// A book whose first page is shown, until it is closed: each move of the reader turns the page, is told to the session, and
// moves the kept place.
import type {
  Failure,
  Locator,
  ModuleContext,
  PageDress,
  PagesShown,
  PlaceStart,
  Result,
  TurnWay,
} from "@app/core/contracts";
import { createPlaceKeeper } from "./keep-place.ts";
import type { OpenedBook } from "./open-for-reading.ts";
import { recordSession } from "./record-session.ts";
import { restWhileAloud } from "./rest-while-aloud.ts";

/** What a reader can do with an open book. */
export interface OpenReading {
  readonly turn: (way: TurnWay) => Promise<void>;
  /** The reader has scrolled, and here the pages rest. What he has passed counts as after a turn: read, when there was time for it. */
  readonly scrolled: (shown: PagesShown) => Promise<void>;
  /** Goes to a place that the contents or a link name. What lies between was not read. */
  readonly jump: (to: Locator, begin?: PlaceStart) => Promise<void>;
  /** Changes how the pages look. The place stays, so nothing has to be kept. */
  readonly wear: (dress: PageDress) => Promise<void>;
  /** Something was touched, and the page stays. */
  readonly touch: () => void;
  /**
   * A voice reads the book from now on, or has ended. Meanwhile the session rests and no place is kept, because whoever has the
   * voice writes down both.
   */
  readonly readAloud: (isReadAloud: boolean) => void;
  /** The page is not in front any more, and may end without a word: keeps the place, and no time counts until `show`. */
  readonly hide: () => void;
  readonly show: () => void;
  readonly close: () => void;
}

/** Who hears what the moves of the reader have done. */
interface MoveListeners {
  /** Hears after each move why it failed or why its place could not be kept, or `undefined`. The book stays open. */
  readonly onMoved: (failure: Failure | undefined) => void;
  /** Hears which page has come, as soon as it is there. */
  readonly onShown: (shown: PagesShown) => void;
}

/** Begins to read an opened book. */
export function readOpenBook(
  context: ModuleContext,
  book: OpenedBook,
  { onMoved, onShown }: MoveListeners,
): OpenReading {
  const { edition, pages } = book;
  const session = restWhileAloud(recordSession(context, book), pages.shown);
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
    onShown(moved.value);
    if (!session.isReadAloud()) await keep(moved.value.place);
  }

  /** Tries again to keep a place that the storage has refused. */
  const keepPlace = (): void => {
    if (!session.isReadAloud()) void keep(pages.shown().place);
  };
  return {
    turn: (way) => move(pages.turn(way), session.turned),
    scrolled: (shown) => move(Promise.resolve({ ok: true, value: shown }), session.turned),
    jump: (to, begin) => move(pages.goTo(to, begin), session.jumped),
    wear: (dress) => {
      session.touch();
      return pages.wear(dress);
    },
    touch: session.touch,
    readAloud: session.readAloud,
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
