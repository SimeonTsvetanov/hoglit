// The reading of a book, for the component that shows it.
import type { ModuleContext, Outline, PagesShown, TextPoint, TurnWay } from "@app/core/contracts";
import { comparePlaces } from "@app/core/locator";
import { FIRST_WORDS_PER_MINUTE } from "@app/core/sessions";
import { type RefObject, useEffect, useEffectEvent, useRef, useState } from "react";
import { addBackStep } from "../../shell/layers/index.ts";
import { placeOfEntry, showOpenPage } from "./open-page.ts";
import { readDress } from "./page-dress.ts";
import { readSpeed } from "./read-speed.ts";
import { type Reading, type ReadingView, startReading } from "./reading.ts";

/** What the component draws, and the element that it gives to the pages. */
interface ReadingInUse {
  readonly view: ReadingView;
  /** Belongs on an empty element: the pages are put into it. */
  readonly box: RefObject<HTMLDivElement | null>;
  readonly turn: (way: TurnWay) => void;
  /** Something beside the page was touched. */
  readonly touch: () => void;
}

/** Which book, and who hears of the taps on its pages. */
interface UseReadingOptions {
  readonly bookId: string;
  readonly onTouch: (where: "edge" | "middle") => void;
}

/**
 * Opens a book when the component is drawn and closes it with the component. For another try, draw it under another key.
 * Which page is open, `useOpenPage` tells.
 */
export function useReading(
  context: ModuleContext,
  { bookId, onTouch }: UseReadingOptions,
): ReadingInUse {
  const box = useRef<HTMLDivElement>(null);
  const current = useRef<Reading>(undefined);
  const [view, setView] = useState<ReadingView>({ state: "opening" });
  const tellTouch = useEffectEvent(onTouch);
  useEffect(() => {
    if (box.current === null) return;
    // An element of its own for each reading. While developing React runs an effect twice, and the pages of the first
    // reading would still be leaving when those of the second come.
    const host = document.createElement("div");
    host.className = "reader-host";
    box.current.append(host);
    const teller = tellOpenPage(context, bookId, () => reading);
    const reading = startReading(context, {
      bookId,
      host,
      dress: readDress(host),
      onView: setView,
      onShown: teller.onShown,
      onTouch: (where) => {
        tellTouch(where);
      },
    });
    current.current = reading;
    const followVisibility = (): void => {
      if (document.hidden) reading.hide();
      else reading.show();
    };
    followVisibility(); // a book can be opened again in a tab that nobody looks at
    // A phone may end an app that is not in front, without a word. Not at `pagehide` too: a page that is being left cannot
    // read a record any more, and without that nothing is written. So a turn writes its place at once, and the recorder saves
    // the session every 30 seconds.
    document.addEventListener("visibilitychange", followVisibility);
    return () => {
      document.removeEventListener("visibilitychange", followVisibility);
      teller.close();
      reading.close();
      host.remove();
    };
  }, [context, bookId]);
  return {
    view,
    box,
    turn: (way) => void current.current?.turn(way),
    touch: () => current.current?.touch(),
  };
}

/** Keeps `useOpenPage` up to date while a book is open. */
interface OpenPageTeller {
  readonly onShown: (shown: PagesShown, outline: Outline | undefined) => void;
  readonly close: () => void;
}

/** Tells the other parts of the screen which page is open, and how fast it is read as soon as the storage knows. */
function tellOpenPage(
  context: ModuleContext,
  bookId: string,
  reading: () => Reading,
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
    await reading().jump(placeOfEntry(before.outline, entry, from.countingRule));
    if (isClosed || comparePlaces(open?.shown.place ?? from, from) === 0) return;
    addBackStep(() => void reading().jump(from));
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
