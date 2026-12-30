// The reading of a book, for the component that shows it.
import type { ModuleContext, TurnWay } from "@app/core/contracts";
import {
  type RefObject,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { Spread } from "../../shell/layers/index.ts";
import { pageColourFor } from "../../shell/look/index.ts";
import { useWords } from "../../shell/words/index.ts";
import { lookAtPicture } from "./picture/looked-at.ts";
import { type DressedReading, type Paint, readInDress } from "./read-in-dress.ts";
import type { ReadingView } from "./reading.ts";
import { tellOpenBook } from "./tell-open-book.ts";
import { readerWords } from "./words.ts";

/** What the component draws, and the element that it gives to the pages. */
interface ReadingInUse extends Paint {
  readonly view: ReadingView;
  /** Belongs on an empty element: the pages are put into it. */
  readonly box: RefObject<HTMLDivElement | null>;
  readonly turn: (way: TurnWay) => void;
  /** Something beside the page was touched. */
  readonly touch: () => void;
}

/** Which book, on what, and who hears of the taps on its pages. */
interface UseReadingOptions {
  readonly bookId: string;
  /** The two pages of the window, when the screen has both. */
  readonly spread: Spread | undefined;
  readonly onTouch: (where: "edge" | "middle") => void;
}

/** What the frame has until the choice of the reader is read. */
const usualPaint = (): Paint => ({
  pageColour: pageColourFor(undefined),
  warmLight: 0,
  isRoll: false,
});

/** Returns what other modules may do with an open book. The reading is asked for only then: it begins after them. */
const waysOf = (reading: () => DressedReading): Parameters<typeof tellOpenBook>[2] => ({
  turn: (way) => reading().turn(way),
  jump: (to, begin) => reading().jump(to, begin),
  findLink: (name) => reading().findLink(name),
  readAloud: (isReadAloud) => {
    reading().readAloud(isReadAloud);
  },
  mark: (marks) => {
    reading().mark(marks);
  },
  seenMarks: () => reading().seenMarks(),
  readText: (chapter) => reading().readText(chapter),
  deselect: () => {
    reading().deselect();
  },
});

/**
 * Opens a book when the component is drawn and closes it with the component. For another try, draw it under another key.
 * Which page is open, `useOpenBook` tells.
 */
export function useReading(
  context: ModuleContext,
  { bookId, spread, onTouch }: UseReadingOptions,
): ReadingInUse {
  const box = useRef<HTMLDivElement>(null);
  const current = useRef<DressedReading>(undefined);
  const [view, setView] = useState<ReadingView>({ state: "opening" });
  const [paint, setPaint] = useState(usualPaint);
  const say = useWords(readerWords);
  const sayGlass = useEffectEvent(() => say("picture.look"));
  const tellTouch = useEffectEvent(onTouch);
  const standOnSpread = useEffectEvent((reading: DressedReading) => {
    reading.stand(spread);
  });
  useEffect(() => {
    if (box.current === null) return;
    const teller = tellOpenBook(
      context,
      bookId,
      waysOf(() => reading),
    );
    const reading = readInDress(context, bookId, box.current, {
      onView: setView,
      onPaint: setPaint,
      onShown: teller.onShown,
      onSelect: teller.onSelect,
      onMark: teller.onMark,
      onLink: teller.onLink,
      glass: {
        label: () => sayGlass(),
        onOpen: (picture) => {
          lookAtPicture(bookId, picture);
        },
      },
      onTouch: (where) => {
        tellTouch(where);
      },
    });
    current.current = reading;
    standOnSpread(reading);
    return () => {
      teller.close();
      reading.close();
    };
  }, [context, bookId]);
  // Before the browser draws, or the text would be laid out for the new window in the old way first.
  const { left, between, right, hasHinge } = spread ?? {};
  useLayoutEffect(() => {
    if (current.current !== undefined) standOnSpread(current.current);
  }, [left, between, right, hasHinge]);
  return {
    view,
    ...paint,
    box,
    turn: (way) => void current.current?.turn(way),
    touch: () => current.current?.touch(),
  };
}
