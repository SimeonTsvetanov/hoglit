// What stands in the window, and how it moves. Which pages come next is decided in open-fixed.ts.
import type { PageDress, PagesOptions, Publication, Result, TurnWay } from "@app/core/contracts";
import { slideFrom } from "@app/engines/pages/renderers";
import { createNearSheets, type NearSheets } from "./near-sheets.ts";
import type { SpreadPages } from "./spreads.ts";
import { type Frame, restingView, type View } from "./zoom.ts";

/** What the stage is built with. */
interface StageParts extends Pick<PagesOptions<HTMLElement>, "host" | "dress" | "slideMs"> {
  readonly publication: Publication;
  readonly fixedPages: NonNullable<Publication["fixedPages"]>;
}

/** The pages in the window. */
export interface Stage extends PageMovement {
  /** Fills the host. Fingers and the mouse arrive here. */
  readonly element: HTMLElement;
  /** Takes another layout, or the same one for a window of another size. After it comes `show`. */
  readonly lay: (spreads: readonly SpreadPages[], dress: PageDress) => void;
  /** Shows a spread, once it is drawn. With a way it comes in from its side. After a failure the old one is still there. */
  readonly show: (spread: number, way?: TurnWay) => Promise<Result<void>>;
  readonly frame: () => Frame;
  readonly view: () => View;
  /** Returns the view with which the pages begin. */
  readonly rest: () => View;
  /** Changes what is seen of the pages, and draws them sharper once that has rested for a moment. */
  readonly look: (view: View, isSmooth?: boolean) => void;
  readonly close: () => void;
}

/** What the hands move. One picture alone (open-picture.ts) is moved by them in the same way as pages. */
export type Movable = Pick<
  Stage,
  "element" | "frame" | "view" | "rest" | "look" | "drag" | "settle" | "sideOf"
>;

/** The pages as they are seen, a little beside where they stand. */
interface PageMovement {
  /** Lays them so far beside their place, as a finger drags them. Nothing moves for a reader who wants no movement. */
  readonly drag: (x: number) => void;
  /** Says whether a finger has laid them beside their place. */
  readonly isDragged: () => boolean;
  /** Leads pages back that were dragged and not turned. */
  readonly settle: () => void;
  /** Says on which side the pages lie to which a turn leads: 1 on the right, and -1 on the left. */
  readonly sideOf: (way: TurnWay) => 1 | -1;
}

/** So long a view has to rest before its pages are drawn anew: in the middle of a movement that would hold it up. */
const RESTS_MS = 180;
/** The movement down on a page. */
const STEP_MS = 220;

/** Builds an empty stage in the host. */
export function createStage(parts: StageParts): Stage {
  const { publication, fixedPages, slideMs = () => 0 } = parts;
  const { element, strip } = buildElements(parts.host, publication.title);
  const pageCount = publication.chapterCount;
  const sheets = createNearSheets({ strip, fixedPages, pageCount });
  const { turned, ...movement } = createMovement(strip, fixedPages.direction, slideMs);
  let { fit } = parts.dress;
  let view = restingView(sheets.frame(), fit, "top");
  let sharpening: ReturnType<typeof setTimeout> | undefined;
  const state = { isClosed: false };

  return {
    ...{ element, ...movement },
    lay: (spreads, dress) => {
      fit = dress.fit;
      Object.assign(element.style, { background: dress.paperColour, color: dress.textColour });
      sheets.lay({ spreads, fit });
    },
    show: async (spread, way) => {
      const drawn = await sheets.draw(spread);
      if (!drawn.ok || state.isClosed) return drawn;
      view = restingView(sheets.frame(spread), fit, way === "back" ? "end" : "top");
      sheets.seat(spread, view);
      if (way !== undefined) turned(way);
      return drawn;
    },
    frame: () => sheets.frame(),
    view: () => view,
    rest: () => restingView(sheets.frame(), fit, "top"),
    look: (next, isSmooth = false) => {
      if (isSmooth && slideMs() > 0) moveSmoothly(sheets, view, next);
      else sheets.look(next);
      view = next;
      clearTimeout(sharpening);
      sharpening = setTimeout(() => {
        sheets.sharpen(next.scale);
      }, RESTS_MS);
    },
    close: () => {
      state.isClosed = true;
      clearTimeout(sharpening);
      sheets.release();
      element.remove();
    },
  };
}

function moveSmoothly({ look }: NearSheets, from: View, to: View): void {
  const before = look(from)?.style.transform ?? "";
  const sheet = look(to);
  if (sheet === undefined) return;
  const frames = [before, sheet.style.transform].map((one) => ({ transform: one || "none" }));
  sheet.animate(frames, { duration: STEP_MS, easing: "ease-out" });
}

/** Moves the strip on which the pages stand side by side. Only by `transform`, which needs no layout. */
function createMovement(
  strip: HTMLElement,
  direction: "ltr" | "rtl",
  slideMs: () => number,
): PageMovement & { readonly turned: (way: TurnWay) => void } {
  let dragged = 0;
  const comeFrom = (x: number): void => {
    dragged = 0;
    strip.style.transform = "";
    if (slideMs() > 0) slideFrom(strip, `translateX(${String(x)}px)`, slideMs());
  };
  const sideOf: PageMovement["sideOf"] = (way) =>
    (way === "forward") === (direction === "ltr") ? 1 : -1;
  return {
    sideOf,
    isDragged: () => dragged !== 0,
    turned: (way) => {
      const { clientWidth: width } = strip;
      comeFrom(Math.max(-width, Math.min(width, dragged + width * sideOf(way))));
    },
    drag: (x) => {
      if (slideMs() === 0) return;
      dragged = x;
      strip.style.transform = `translateX(${String(x)}px)`;
    },
    settle: () => {
      if (dragged !== 0) comeFrom(dragged);
    },
  };
}

function buildElements(
  host: HTMLElement,
  title: string,
): { readonly element: HTMLElement; readonly strip: HTMLElement } {
  const element = document.createElement("div");
  element.role = "group";
  element.ariaLabel = title;
  Object.assign(element.style, {
    ...{ position: "absolute", inset: "0", overflow: "hidden" },
    // All that a finger does here is answered by hands.ts.
    ...{ touchAction: "none", userSelect: "none", webkitUserSelect: "none" },
  });
  const strip = document.createElement("div");
  Object.assign(strip.style, { position: "absolute", inset: "0", willChange: "transform" });
  element.append(strip);
  host.append(element);
  return { element, strip };
}
