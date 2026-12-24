// The reading of a book, for the component that shows it.
import type { ModuleContext } from "@app/core/contracts";
import { type RefObject, useEffect, useRef, useState } from "react";
import { readDress } from "./page-dress.ts";
import { type ReadingView, startReading } from "./reading.ts";

/** What the component draws, and the element that it gives to the pages. */
interface ReadingInUse {
  readonly view: ReadingView;
  /** Belongs on an empty element: the pages are put into it. */
  readonly box: RefObject<HTMLDivElement | null>;
}

/** Opens a book when the component is drawn and closes it with the component. For another try, draw it under another key. */
export function useReading(context: ModuleContext, bookId: string): ReadingInUse {
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<ReadingView>({ state: "opening" });
  useEffect(() => {
    if (box.current === null) return;
    // An element of its own for each reading. While developing React runs an effect twice, and the pages of the first
    // reading would still be leaving when those of the second come.
    const host = document.createElement("div");
    host.className = "reader-host";
    box.current.append(host);
    const reading = startReading(context, {
      bookId,
      host,
      dress: readDress(host),
      onView: setView,
    });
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
      reading.close();
      host.remove();
    };
  }, [context, bookId]);
  return { view, box };
}
