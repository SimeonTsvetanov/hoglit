// The reading of a book, for the component that shows it.
import type { ModuleContext, TurnWay } from "@app/core/contracts";
import { type RefObject, useEffect, useEffectEvent, useRef, useState } from "react";
import { type PageColour, pageColourFor } from "../../shell/look/index.ts";
import { type DressedReading, readInDress } from "./read-in-dress.ts";
import type { ReadingView } from "./reading.ts";
import { tellOpenPage } from "./tell-open-page.ts";

/** What the component draws, and the element that it gives to the pages. */
interface ReadingInUse {
  readonly view: ReadingView;
  /** The colour of the page, for `data-page-colour` on the frame around it. */
  readonly pageColour: PageColour;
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
  const current = useRef<DressedReading>(undefined);
  const [view, setView] = useState<ReadingView>({ state: "opening" });
  const [pageColour, setPageColour] = useState(() => pageColourFor(undefined));
  const tellTouch = useEffectEvent(onTouch);
  useEffect(() => {
    if (box.current === null) return;
    const teller = tellOpenPage(context, bookId, (to) => reading.jump(to));
    const reading = readInDress(context, bookId, box.current, {
      onView: setView,
      onPageColour: setPageColour,
      onShown: teller.onShown,
      onTouch: (where) => {
        tellTouch(where);
      },
    });
    current.current = reading;
    return () => {
      teller.close();
      reading.close();
    };
  }, [context, bookId]);
  return {
    view,
    pageColour,
    box,
    turn: (way) => void current.current?.turn(way),
    touch: () => current.current?.touch(),
  };
}
