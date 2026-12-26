// The sheets that are there: the one that is seen, and one on each side of it, drawn before anybody turns to them.
import type { FixedPages, PageDress, Result } from "@app/core/contracts";
import { createSheet, type Sheet } from "./sheet.ts";
import type { SpreadPages } from "./spreads.ts";
import { type Frame, restingView, type Size, type View } from "./zoom.ts";

/** Where the sheets stand, and what is on them. */
interface NearSheetsParts {
  /** As wide as the window. The sheets on both sides stand beside it. */
  readonly strip: HTMLElement;
  readonly fixedPages: FixedPages;
  readonly pageCount: number;
}

/** How the pages are laid out. */
export interface Layout extends Pick<PageDress, "fit"> {
  readonly spreads: readonly SpreadPages[];
}

/** The sheets around the one that is seen. */
export interface NearSheets {
  /** Takes another layout. Sheets that do not fit it any more are let go. */
  readonly lay: (layout: Layout) => void;
  /** Draws a spread, seen as it is when somebody comes to it. The one that is seen stays where it is. */
  readonly draw: (spread: number) => Promise<Result<void>>;
  /** Draws the spread that is seen anew, for a page that is seen so many times as large. */
  readonly sharpen: (scale: number) => void;
  /** Puts a spread that was drawn into the window, and begins to draw those beside it. */
  readonly seat: (spread: number, view: View) => void;
  /** The element that is seen, for a movement of its own. */
  readonly look: (view: View) => HTMLElement | undefined;
  /** Returns what is around the view of a spread. Without a number: of the one that is seen. */
  readonly frame: (spread?: number) => Frame;
  readonly release: () => void;
}

/** The sheets by the number of their spread. */
class Sheets extends Map<number, Sheet> {
  /** Lets every other one go, with the memory of its pictures. */
  keep(isKept: (spread: number) => boolean): void {
    for (const [spread, sheet] of this) {
      if (isKept(spread)) continue;
      sheet.release();
      this.delete(spread);
    }
  }
}

/** Creates them. Nothing is there until `lay` and `draw`. */
export function createNearSheets({ strip, fixedPages, pageCount }: NearSheetsParts): NearSheets {
  const sheets = new Sheets();
  let layout: Layout = { spreads: [] };
  let seated = 0;
  /** Counts what has made the work before useless: other sheets are near now, or none. */
  let round = 0;

  const windowSize = (): Size => ({ width: strip.clientWidth, height: strip.clientHeight });
  const frame: NearSheets["frame"] = (spread = seated) => {
    const window = windowSize();
    return { window, pages: sheets.get(spread)?.sizeIn(window) ?? window };
  };
  /** One before is come to at its end. */
  const restOf = (spread: number): View =>
    restingView(frame(spread), layout.fit, spread < seated ? "end" : "top");
  const draw = async (spread: number): Promise<Result<void>> => {
    const pages = layout.spreads[spread];
    if (pages === undefined) return { ok: true, value: undefined };
    const sheet = sheets.get(spread) ?? createSheet({ pages, fixedPages, pageCount });
    sheets.set(spread, sheet);
    return sheet.draw(windowSize(), restOf(spread).scale);
  };
  const place = (spread: number, view: View): void => {
    const side = (spread - seated) * (fixedPages.direction === "ltr" ? 1 : -1);
    putBeside(strip, sheets.get(spread), side, view);
  };
  /** First what comes next. A failure is told when somebody turns to it. */
  const drawBeside = async (): Promise<void> => {
    const mine = round;
    for (const spread of [seated + 1, seated - 1]) {
      if (mine !== round) return;
      await draw(spread);
      if (mine === round) place(spread, restOf(spread));
    }
  };

  return {
    frame,
    draw,
    lay: (next) => {
      round += 1;
      // As many spreads of the same book are the same spreads.
      if (next.spreads.length !== layout.spreads.length) sheets.keep(() => false);
      layout = next;
    },
    sharpen: (scale) => void sheets.get(seated)?.draw(windowSize(), scale),
    seat: (spread, view) => {
      round += 1;
      seated = spread;
      sheets.keep((one) => Math.abs(one - seated) <= 1);
      for (const one of sheets.keys()) place(one, one === seated ? view : restOf(one));
      setTimeout(() => void drawBeside()); // after this one is seen
    },
    look: (view) => {
      const sheet = sheets.get(seated);
      sheet?.look(view);
      return sheet?.element;
    },
    release: () => {
      round += 1;
      sheets.keep(() => false);
    },
  };
}

/** Puts a sheet so many windows to the right. */
function putBeside(strip: HTMLElement, sheet: Sheet | undefined, side: number, view: View): void {
  if (sheet === undefined) return;
  sheet.element.style.left = `${String(side * 100)}%`;
  sheet.element.inert = side !== 0; // a screen reader finds only what is seen
  if (sheet.element.parentElement === null) strip.append(sheet.element);
  sheet.look(view);
}
