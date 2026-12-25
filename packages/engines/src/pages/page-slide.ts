// The movement of a turn. The copied engine shows the new page at once, and everything that is known of it is known then: here
// it only looks as if it came from the side. So a turn is never slower for its movement, and the next one never waits for it.
import type { PagesOptions, TurnWay } from "@app/core/contracts";
import type { Paginator } from "../vendor/foliate-js/paginator.js";

/** The pages as they are seen, a little beside where they stand. */
export interface PageSlide {
  /** Takes the frame in which every piece stands. */
  readonly begin: (frame: Document) => void;
  /** Lets the page to which the engine has turned come in from its side. */
  readonly turned: (way: TurnWay) => void;
  /** Lays the page so many pixels beside its place, as a finger drags it. Nothing moves for a reader who wants no movement. */
  readonly drag: (x: number) => void;
  /** Leads back a page that was dragged and not turned. */
  readonly settle: () => void;
}

/** Quick at first, so that the new page can be read long before it stands still. */
const EASING = "cubic-bezier(0.22, 0.8, 0.3, 1)";

/** Moves the pages of a paginator. Only by `transform`, which needs no layout. */
export function createPageSlide(
  paginator: Paginator,
  slideMs: PagesOptions<HTMLElement>["slideMs"] = () => 0,
): PageSlide {
  /** Its body is asked for anew each time: every piece of the book brings one of its own, and the old one knows nothing any more. */
  let page: Document | undefined;
  /** The box around the frame, as wide as all pages of the piece. The engine scrolls what is around it. */
  let strip: HTMLElement | undefined;
  let moving: Animation | undefined;
  let dragged = 0;

  /** Where the page is seen now. */
  const place = (axis: "X" | "Y"): number => {
    if (dragged !== 0 || strip === undefined || moving?.playState !== "running") return dragged;
    const { m41, m42 } = new DOMMatrix(getComputedStyle(strip).transform);
    return axis === "X" ? m41 : m42;
  };
  const comeFrom = (axis: "X" | "Y", from: number, duration: number): void => {
    moving?.cancel();
    dragged = 0;
    if (strip === undefined) return;
    strip.style.transform = "";
    if (duration === 0 || from === 0) return;
    const frames = [{ transform: `translate${axis}(${String(from)}px)` }, { transform: "none" }];
    moving = strip.animate(frames, { duration, easing: EASING });
  };

  return {
    begin: (frame) => {
      page = frame;
      strip = frame.defaultView?.frameElement?.parentElement ?? undefined;
      // One layer for as long as the book is open: made only for a turn, its first pictures would come too late.
      if (strip !== undefined) strip.style.willChange = "transform";
    },
    turned: (way) => {
      if (page === undefined) return;
      const { size } = paginator;
      const axis = getComputedStyle(page.body).writingMode.startsWith("vertical") ? "Y" : "X";
      const from = place(axis) + size * sideOf(paginator, way);
      comeFrom(axis, Math.max(-size, Math.min(size, from)), slideMs());
    },
    drag: (x) => {
      if (strip === undefined || slideMs() === 0) return;
      moving?.cancel();
      dragged = x;
      strip.style.transform = `translateX(${String(x)}px)`;
    },
    settle: () => {
      if (dragged !== 0) comeFrom("X", dragged, slideMs());
    },
  };
}

/** Returns on which side the page lies to which a turn leads: 1 on the right, or below, and -1 on the left. */
export function sideOf(paginator: Paginator, way: TurnWay): 1 | -1 {
  const isRightToLeft = paginator.getAttribute("dir") === "rtl"; // written by the engine, from the text
  return (way === "forward") === isRightToLeft ? -1 : 1;
}
