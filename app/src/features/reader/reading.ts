// One book from the moment its screen opens until it closes, also when it does not open. It knows no React; use-reading.ts
// joins it to the screen, and read-open-book.ts holds what happens once the first page is shown.
import type {
  Edition,
  Failure,
  Locator,
  ModuleContext,
  OpenPages,
  PageDress,
  PagesOptions,
  PagesShown,
  PlaceStart,
  Stored,
  TurnWay,
} from "@app/core/contracts";
import { LONGEST_PAUSE_MS } from "../../shell/layers/index.ts";
import { shortTime } from "../../shell/look/index.ts";
import { chooseTurn } from "./choose-turn.ts";
import { openForReading, type OpenedBook } from "./open-for-reading.ts";
import { type OpenReading, readOpenBook } from "./read-open-book.ts";
import { createWaysToPages, type WaysToPages } from "./ways-to-pages.ts";

/** What the screen shows of it. */
export type ReadingView =
  | { readonly state: "opening" }
  /** It did not open. */
  | { readonly state: "failed"; readonly failure: Failure }
  /** It can be read. The failure of the last turn, or of keeping the place, does not close it. */
  | { readonly state: "open"; readonly failure: Failure | undefined };

/** Without a failure always this one, so that a turn draws nothing anew but the page. */
const OPEN: ReadingView = { state: "open", failure: undefined };

/** What a reading needs. `onSelect`, `onMark`, `onLink` and `glass` hear what the reader has in hand on the pages. */
export interface ReadingOptions extends Pick<
  PagesOptions<HTMLElement>,
  "onSelect" | "onMark" | "onLink" | "glass"
> {
  readonly bookId: string;
  /** The element that the pages fill. */
  readonly host: HTMLElement;
  readonly dress: PageDress;
  /** Hears of each new view, until the reading is closed. The first is `"opening"`, and it is not told. */
  readonly onView: (view: ReadingView) => void;
  /** Hears which page is open: the first one, each that a turn or a jump leads to, and the same one in another dress. */
  readonly onShown?: ((shown: PagesShown, edition: Stored<Edition>) => void) | undefined;
  /** Hears of each tap that counts: whether it turns the page or lies in the middle. A swipe and a scroll are one at the edge. */
  readonly onTouch?: ((where: "edge" | "middle") => void) | undefined;
}

/** A book that is being read. */
export interface Reading
  extends
    Pick<OpenPages, "mark" | "seenMarks" | "deselect" | "readText">,
    Pick<WaysToPages["ways"], "findLink"> {
  readonly turn: (way: TurnWay) => Promise<void>;
  /** Does what a tap on the pages would do, for one beside them: from 0 at the left edge to 1 at the right. */
  readonly tap: (across: number) => void;
  /** Goes to a place that the contents or a link name. Nothing happens while the book is still opening. */
  readonly jump: (to: Locator, begin?: PlaceStart) => Promise<void>;
  /** Something beside the page was touched, such as a bar: it counts as reading, and the page stays. */
  readonly touch: () => void;
  /** A voice reads the book from now on, or has ended: see `OpenReading`. */
  readonly readAloud: (isReadAloud: boolean) => void;
  /** Changes how the pages look. The place stays, also while the book is still opening. */
  readonly wear: (dress: PageDress) => Promise<void>;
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
  { bookId, host, dress, onView, onShown, onTouch, ...onPages }: ReadingOptions,
): Reading {
  let book: OpenReading | undefined;
  let isHidden = false;
  let worn = dress;
  let isClosed = false;
  let tellShown = (): void => undefined;
  const { show, showOpen } = tellViews(onView, () => isClosed);
  const others = createWaysToPages(showOpen);
  const follow = (move: Promise<void> | undefined): Promise<void> => followMove(move, show);
  const finger = hearFinger({ current: () => book, dress: () => worn, follow, onTouch });

  async function open(): Promise<void> {
    const looks = { host, dress, slideMs: shortTime, ...onPages };
    const opened = await openForReading(context, bookId, { ...looks, ...finger });
    if (!opened.ok) show({ state: "failed", failure: opened.error });
    else if (isClosed) opened.value.close();
    else begin(opened.value);
  }

  function begin(opened: OpenedBook): void {
    others.begin(opened);
    tellShown = () => onShown?.(opened.pages.shown(), opened.edition);
    book = readOpenBook(context, opened, { onMoved: showOpen, onShown: tellShown });
    if (isHidden) book.hide();
    tellShown();
    show(OPEN);
    if (worn !== dress) void wear(worn);
  }

  async function wear(next: PageDress): Promise<void> {
    worn = next;
    await follow(book?.wear(next));
    if (!isClosed) tellShown(); // other marks are seen on it now
  }

  open().catch((cause: unknown) => {
    show({ state: "failed", failure: reportMistake("A book did not open", cause) });
  });

  return {
    turn: (way) => follow(book?.turn(way)),
    tap: finger.onTap,
    jump: (to, begin) => follow(isClosed ? undefined : book?.jump(to, begin)),
    touch: () => book?.touch(),
    readAloud: (isReadAloud) => book?.readAloud(isReadAloud),
    wear,
    ...others.ways,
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
      others.end();
      book?.close();
    },
  };
}

/** Tells the screen what to show, for as long as the book is not closed. */
function tellViews(onView: ReadingOptions["onView"], isClosed: () => boolean) {
  const show = (view: ReadingView): void => {
    if (!isClosed()) onView(view);
  };
  const showOpen = (failure: Failure | undefined): void => {
    show(failure === undefined ? OPEN : { state: "open", failure });
  };
  return { show, showOpen };
}

interface FingerParts extends Pick<ReadingOptions, "onTouch"> {
  readonly current: () => OpenReading | undefined;
  readonly follow: (move: Promise<void> | undefined) => Promise<void>;
  /** What the pages have on now. On a roll a finger scrolls, and a tap means the middle wherever it comes. */
  readonly dress: () => PageDress;
}

/** Makes of each tap, each swipe and each scroll on the pages what it means. */
function hearFinger({ current, dress, follow, onTouch }: FingerParts) {
  const wayAt = (across: number): TurnWay | undefined =>
    dress().flow === "roll" ? undefined : chooseTurn(across);
  const turn = (way: TurnWay): void => {
    void follow(current()?.turn(way));
    onTouch?.("edge");
  };
  const onTap = leaveOutDoubleTap((across) => {
    const way = wayAt(across);
    if (way !== undefined) {
      turn(way);
      return;
    }
    current()?.touch();
    onTouch?.("middle");
  });
  return {
    onTap,
    onSwipe: turn,
    isMiddle: (across: number) => wayAt(across) === undefined,
    onScroll: (shown: PagesShown): void => {
      void follow(current()?.scrolled(shown));
      onTouch?.("edge");
    },
  };
}

/**
 * Leaves out the second tap of a double tap on the cover: it was not meant for the page, and the shell cannot hear it
 * (double-tap.ts).
 */
function leaveOutDoubleTap(onTap: (across: number) => void): (across: number) => void {
  const openedAt = performance.now();
  return (across) => {
    if (performance.now() - openedAt >= LONGEST_PAUSE_MS) onTap(across);
  };
}

/** Waits for a move. One that breaks because of a mistake of ours is told like one that failed. */
async function followMove(
  move: Promise<void> | undefined,
  show: (view: ReadingView) => void,
): Promise<void> {
  try {
    await move;
  } catch (cause) {
    show({ state: "open", failure: reportMistake("A page did not turn", cause) });
  }
}

/** Writes a mistake of ours into the console, and returns what the reader is told of it. */
function reportMistake(what: string, cause: unknown): Failure {
  console.error(
    `${what} because of a mistake of ours. The reader sees a note and can try again. The cause follows.`,
    cause,
  );
  return { code: "PART_NOT_SHOWN", cause };
}
