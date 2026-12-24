// One book from the moment its screen opens until it closes, also when it does not open. It knows no React; use-reading.ts
// joins it to the screen, and read-open-book.ts holds what happens once the first page is shown.
import type {
  Failure,
  Locator,
  ModuleContext,
  Outline,
  PageDress,
  PagesShown,
  TurnWay,
} from "@app/core/contracts";
import { LONGEST_PAUSE_MS } from "../../shell/layers/index.ts";
import { chooseTurn } from "./choose-turn.ts";
import { openForReading, type OpenedBook } from "./open-for-reading.ts";
import { type OpenReading, readOpenBook } from "./read-open-book.ts";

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
  /** Hears which page is open: the first one, and each that a turn or a jump leads to. */
  readonly onShown?: ((shown: PagesShown, outline: Outline | undefined) => void) | undefined;
  /** Hears of each tap that counts: whether it turns the page or lies in the middle. */
  readonly onTouch?: ((where: "edge" | "middle") => void) | undefined;
}

/** A book that is being read. */
export interface Reading {
  readonly turn: (way: TurnWay) => Promise<void>;
  /** Goes to a place that the contents or a link name. Nothing happens while the book is still opening. */
  readonly jump: (to: Locator) => Promise<void>;
  /** Something beside the page was touched, such as a bar: it counts as reading, and the page stays. */
  readonly touch: () => void;
  /**
   * The page is not in front any more, and may end without a word: keeps the place, and no time counts until `show`. Also for
   * a book that is still opening.
   */
  readonly hide: () => void;
  readonly show: () => void;
  /** Closes the book, also one that is still opening. */
  readonly close: () => void;
}

/** Begins to read a book, and its session once the first page is shown. */
export function startReading(
  context: ModuleContext,
  { bookId, host, dress, onView, onShown, onTouch }: ReadingOptions,
): Reading {
  const openedAt = performance.now();
  let book: OpenReading | undefined;
  let isHidden = false;
  let isClosed = false;

  const show = (view: ReadingView): void => {
    if (!isClosed) onView(view);
  };
  const showOpen = (failure: Failure | undefined): void => {
    show(failure === undefined ? OPEN : { state: "open", failure });
  };

  const onTap = (across: number): void => {
    // The second tap of a double tap on the cover was not meant for the page, and the shell cannot hear it (double-tap.ts).
    if (performance.now() - openedAt < LONGEST_PAUSE_MS) return;
    const way = chooseTurn(across);
    if (way === undefined) book?.touch();
    else void follow(book?.turn(way));
    onTouch?.(way === undefined ? "middle" : "edge");
  };

  /** Waits for a move. One that breaks because of a mistake of ours is told like one that failed. */
  const follow = (move: Promise<void> | undefined): Promise<void> =>
    Promise.resolve(move).catch((cause: unknown) => {
      showOpen(reportMistake("A page did not turn", cause));
    });

  async function open(): Promise<void> {
    const opened = await openForReading(context, bookId, { host, dress, onTap });
    if (!opened.ok) show({ state: "failed", failure: opened.error });
    else if (isClosed) opened.value.close();
    else begin(opened.value);
  }

  function begin(opened: OpenedBook): void {
    const tellShown = (shown: PagesShown): void => onShown?.(shown, opened.edition.outline);
    book = readOpenBook(context, opened, { onMoved: showOpen, onShown: tellShown });
    if (isHidden) book.hide();
    tellShown(opened.pages.shown());
    show(OPEN);
  }

  open().catch((cause: unknown) => {
    show({ state: "failed", failure: reportMistake("A book did not open", cause) });
  });

  return {
    turn: (way) => follow(book?.turn(way)),
    jump: (to) => follow(isClosed ? undefined : book?.jump(to)),
    touch: () => book?.touch(),
    hide: () => {
      isHidden = true;
      book?.hide();
    },
    show: () => {
      isHidden = false;
      book?.show();
    },
    close: () => {
      isClosed = true;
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
