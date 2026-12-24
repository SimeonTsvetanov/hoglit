// Tells the bars, the quiet line and the contents which page of a book is open (open-page.ts).
import type { Locator, ModuleContext, Outline, PagesShown, TextPoint } from "@app/core/contracts";
import { comparePlaces } from "@app/core/locator";
import { FIRST_WORDS_PER_MINUTE } from "@app/core/sessions";
import { addBackStep } from "../../shell/layers/index.ts";
import { placeOfEntry, showOpenPage } from "./open-page.ts";
import { readSpeed } from "./read-speed.ts";

/** Keeps `useOpenPage` up to date while a book is open. */
interface OpenPageTeller {
  readonly onShown: (shown: PagesShown, outline: Outline | undefined) => void;
  readonly close: () => void;
}

/**
 * Tells the other parts of the screen which page is open, and how fast it is read as soon as the storage knows.
 *
 * @param jump - Goes to a place of the book.
 */
export function tellOpenPage(
  context: ModuleContext,
  bookId: string,
  jump: (to: Locator) => Promise<void>,
): OpenPageTeller {
  let isClosed = false;
  let wordsPerMinute = FIRST_WORDS_PER_MINUTE;
  let open: { readonly shown: PagesShown; readonly outline: Outline | undefined } | undefined;

  function tell(): void {
    if (isClosed || open === undefined) return;
    showOpenPage(bookId, { ...open, wordsPerMinute, goTo: (entry) => void goTo(entry) });
  }

  async function goTo(entry: TextPoint): Promise<void> {
    const before = open;
    if (before === undefined) return;
    const from = before.shown.place;
    await jump(placeOfEntry(before.outline, entry, from.countingRule));
    if (isClosed || comparePlaces(open?.shown.place ?? from, from) === 0) return;
    addBackStep(() => void jump(from));
  }

  return {
    onShown: (shown, outline) => {
      // Asked with the first page and not before it, so that nothing holds that up.
      if (open === undefined) {
        void readSpeed(context).then((speed) => {
          wordsPerMinute = speed;
          tell();
        });
      }
      open = { shown, outline };
      tell();
    },
    close: () => {
      isClosed = true;
      showOpenPage(bookId, undefined);
    },
  };
}
