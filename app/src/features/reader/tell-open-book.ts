// Tells everything beside the pages which page of a book is open and what the reader has in hand on it (shell.reading): the
// bars, the quiet line, the sheets, and the other modules.
import type {
  Edition,
  Locator,
  ModuleContext,
  PageMark,
  PagesShown,
  SelectedText,
  Stored,
  TappedLink,
  TextPoint,
} from "@app/core/contracts";
import { comparePlaces, placeOfEntry } from "@app/core/locator";
import { FIRST_WORDS_PER_MINUTE } from "@app/core/sessions";
import { addBackStep, dropBackStep } from "../../shell/layers/index.ts";
import { type OpenBook, showOpenBook, takeWantedPlace } from "../../shell/reading/index.ts";
import { followLink } from "./follow-link.ts";
import type { Reading } from "./reading.ts";
import { readSpeed } from "./read-speed.ts";

/** Keeps the open book of `shell.reading` up to date. */
interface OpenBookTeller {
  readonly onShown: (shown: PagesShown, edition: Stored<Edition>) => void;
  readonly onSelect: (selected: SelectedText | undefined) => void;
  readonly onMark: (markId: string, down: number) => void;
  readonly onLink: (link: TappedLink) => void;
  readonly close: () => void;
}

/** What it does with the pages. */
type OnPages = Pick<
  Reading,
  "turn" | "jump" | "findLink" | "mark" | "seenMarks" | "deselect" | "readText" | "readAloud"
>;

/** What is told beside the page itself. */
type BesidePage = Pick<OpenBook, "touched" | "isReadAloud" | "wordsPerMinute">;
const AT_FIRST: BesidePage = {
  touched: undefined,
  isReadAloud: false,
  wordsPerMinute: FIRST_WORDS_PER_MINUTE,
};

/** Tells which page is open, and how fast it is read as soon as the storage knows. */
export function tellOpenBook(
  context: ModuleContext,
  bookId: string,
  pages: OnPages,
): OpenBookTeller {
  let isClosed = false;
  let open: { readonly shown: PagesShown; readonly edition: Stored<Edition> } | undefined;
  let beside = AT_FIRST;

  function tell(): void {
    if (isClosed || open === undefined) return;
    const { shown, edition } = open;
    const { id: editionId, outline } = edition;
    const now = { bookId, editionId, outline, shown, seenMarks: pages.seenMarks() };
    showOpenBook(bookId, { ...now, ...beside, ...ways });
  }

  const change = (next: Partial<BesidePage>): void => {
    beside = { ...beside, ...next };
    tell();
  };
  const here = (): Locator | undefined => (isClosed ? undefined : open?.shown.place);
  const ways = waysThrough(pages, {
    here,
    onMarked: tell,
    onPutDown: () => {
      change({ touched: undefined });
    },
    onReadAloud: (isReadAloud) => {
      change({ isReadAloud });
    },
  });

  /** Comes with the first page and not before it, so that nothing holds that up. */
  function begin(): void {
    void readSpeed(context).then((wordsPerMinute) => {
      change({ wordsPerMinute });
    });
    const wanted = takeWantedPlace(bookId);
    if (wanted !== undefined) ways.goTo(wanted); // from the page that was kept, so that the first Back returns to it
  }

  return {
    onShown: (shown, edition) => {
      const isFirst = open === undefined;
      const hasMoved = open !== undefined && comparePlaces(open.shown.place, shown.place) !== 0;
      open = { shown, edition };
      if (isFirst) begin();
      change(hasMoved ? { touched: undefined } : {});
    },
    onSelect: (text) => {
      change({ touched: text && { text } });
    },
    onMark: (markId, down) => {
      change({ touched: { markId, down } });
    },
    onLink: followLinksOf(bookId, () => open, pages, ways.goTo),
    close: () => {
      isClosed = true;
      showOpenBook(bookId, undefined);
    },
  };
}

/**
 * Makes what follows a tapped link of the open book. A link whose name the book does not know is a mistake of its engine: it is
 * written to the console, and the page stays.
 */
function followLinksOf(
  bookId: string,
  current: () => { readonly shown: PagesShown; readonly edition: Stored<Edition> } | undefined,
  { findLink, readText }: Pick<OnPages, "findLink" | "readText">,
  goTo: OpenBook["goTo"],
): OpenBookTeller["onLink"] {
  return (link) => {
    const open = current();
    if (open === undefined) return;
    const { shown, edition } = open;
    const placeOf = (point: TextPoint): Locator =>
      placeOfEntry(edition.outline, point, shown.place.countingRule);
    followLink(link, { bookId, findLink, readText, placeOf, goTo }).catch((cause: unknown) => {
      console.error(
        "A link of a book led nowhere. The cause follows; the engine that named the link has to find it.",
        cause,
      );
    });
  };
}

interface WayListeners {
  /** Where the reader is, as long as the book is open. */
  readonly here: () => Locator | undefined;
  readonly onMarked: () => void;
  readonly onPutDown: () => void;
  readonly onReadAloud: (isReadAloud: boolean) => void;
}

/** Makes what other modules can do with the open book. */
function waysThrough(
  pages: OnPages,
  { here, onMarked, onPutDown, onReadAloud }: WayListeners,
): Pick<OpenBook, "goTo" | "follow" | "readAloud" | "mark" | "readText" | "putDown"> {
  return {
    goTo: (place) => void jumpWithReturn(pages, { place, here }),
    follow: followIn(pages),
    readAloud: (isReadAloud) => {
      pages.readAloud(isReadAloud);
      onReadAloud(isReadAloud);
    },
    mark: mergeMarks(pages, onMarked),
    readText: pages.readText,
    putDown: () => {
      pages.deselect();
      onPutDown();
    },
  };
}

/** Makes the way of a voice through the pages: no Back returns from it. */
function followIn({ turn, jump }: Pick<OnPages, "turn" | "jump">): OpenBook["follow"] {
  return (place, way) => (way === "turn" ? turn("forward") : jump(place, "sentence"));
}

/** Jumps to the sentence of a place, and lets the next Back return to the very page before. `here` says where the reader is, as long as the book is open. */
async function jumpWithReturn(
  { jump }: Pick<OnPages, "jump">,
  { place, here }: { readonly place: Locator; readonly here: () => Locator | undefined },
): Promise<void> {
  const from = here();
  if (from === undefined) return;
  const back = { isTaken: false };
  // Before the jump: the new page is seen a moment before all of it is done, and a Back in between would close the book.
  addBackStep(() => {
    back.isTaken = true;
    void jump(from);
  });
  await jump(place, "sentence");
  const to = here();
  const isSamePage = to !== undefined && comparePlaces(to, from) === 0;
  if (isSamePage && !back.isTaken) dropBackStep(); // or the next Back would do nothing that anybody sees
}

/** Lays the marks of all modules on the pages together: each gives only its own, and knows of no other. */
function mergeMarks(
  pages: Pick<OnPages, "mark">,
  onMarked: () => void,
): (owner: string, marks: readonly PageMark[]) => void {
  const byOwner = new Map<string, readonly PageMark[]>();
  return (owner, marks) => {
    byOwner.set(owner, marks);
    pages.mark([...byOwner.values()].flat());
    onMarked();
  };
}
