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
} from "@app/core/contracts";
import { comparePlaces } from "@app/core/locator";
import { FIRST_WORDS_PER_MINUTE } from "@app/core/sessions";
import { addBackStep } from "../../shell/layers/index.ts";
import { showOpenBook, takeWantedPlace, type Touched } from "../../shell/reading/index.ts";
import type { Reading } from "./reading.ts";
import { readSpeed } from "./read-speed.ts";

/** Keeps the open book of `shell.reading` up to date. */
interface OpenBookTeller {
  readonly onShown: (shown: PagesShown, edition: Stored<Edition>) => void;
  readonly onSelect: (selected: SelectedText | undefined) => void;
  readonly onMark: (markId: string, down: number) => void;
  readonly close: () => void;
}

/** What it does with the pages. */
type OnPages = Pick<Reading, "jump" | "mark" | "seenMarks" | "deselect" | "readText">;

/** Tells which page is open, and how fast it is read as soon as the storage knows. */
export function tellOpenBook(
  context: ModuleContext,
  bookId: string,
  pages: OnPages,
): OpenBookTeller {
  let isClosed = false;
  let wordsPerMinute = FIRST_WORDS_PER_MINUTE;
  let open: { readonly shown: PagesShown; readonly edition: Stored<Edition> } | undefined;
  let touched: Touched | undefined;

  function tell(): void {
    if (isClosed || open === undefined) return;
    const { shown, edition } = open;
    const { id: editionId, outline } = edition;
    const seenMarks = pages.seenMarks();
    const now = { bookId, editionId, outline, shown, seenMarks, touched, wordsPerMinute };
    showOpenBook(bookId, { ...now, ...ways });
  }

  const touch = (next: Touched | undefined): void => {
    touched = next;
    tell();
  };
  const here = (): Locator | undefined => (isClosed ? undefined : open?.shown.place);
  const ways = {
    goTo: (place: Locator) => void jumpWithReturn(pages, { place, here }),
    mark: mergeMarks(pages, tell),
    readText: pages.readText,
    putDown: () => {
      pages.deselect();
      touch(undefined);
    },
  };

  /** Comes with the first page and not before it, so that nothing holds that up. */
  function begin(): void {
    void readSpeed(context).then((speed) => {
      wordsPerMinute = speed;
      tell();
    });
    const wanted = takeWantedPlace(bookId);
    if (wanted !== undefined) ways.goTo(wanted); // from the page that was kept, so that the first Back returns to it
  }

  return {
    onShown: (shown, edition) => {
      const isFirst = open === undefined;
      const hasMoved = open !== undefined && comparePlaces(open.shown.place, shown.place) !== 0;
      open = { shown, edition };
      if (hasMoved) touched = undefined;
      if (isFirst) begin();
      tell();
    },
    onSelect: (text) => {
      touch(text && { text });
    },
    onMark: (markId, down) => {
      touch({ markId, down });
    },
    close: () => {
      isClosed = true;
      showOpenBook(bookId, undefined);
    },
  };
}

/** Jumps to the sentence of a place, and lets the next Back return to the very page before. `here` says where the reader is, as long as the book is open. */
async function jumpWithReturn(
  { jump }: Pick<OnPages, "jump">,
  { place, here }: { readonly place: Locator; readonly here: () => Locator | undefined },
): Promise<void> {
  const from = here();
  if (from === undefined) return;
  await jump(place, "sentence");
  const to = here();
  if (to !== undefined && comparePlaces(to, from) !== 0) addBackStep(() => void jump(from));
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
