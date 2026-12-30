// The window over a roll. The browser moves the roll under the finger, with its own weight and rest. Here it is told what of that was the
// hand of the reader and what was our own doing.
import type { PagesOptions } from "@app/core/contracts";
import { slideFrom } from "../slide-from.ts";

/** What hears of the hand. */
interface ScrollerParts extends Pick<PagesOptions<HTMLElement>, "host" | "slideMs"> {
  /** The reader has moved the roll a little, and may go on. */
  readonly onMove: () => void;
  /** It rests again after a movement of the reader. */
  readonly onRest: () => void;
  /** The window has another size, or is seen again after the app has hidden it. */
  readonly onResize: () => void;
}

/** The window, and the roll under it. */
export interface RollScroller {
  readonly element: HTMLElement;
  /** Holds what stands on the roll. */
  readonly strip: HTMLElement;
  /** How far the window is from the beginning of the roll, in CSS pixels. */
  readonly top: () => number;
  /** How large the window is. Nothing while the app hides it. */
  readonly size: () => { readonly width: number; readonly height: number } | undefined;
  /** Puts the window somewhere at once. It gets no further than the roll goes. */
  readonly moveTo: (top: number) => void;
  /** The same, seen as a movement. What stands there can be asked for at once all the same. */
  readonly slideTo: (top: number) => void;
  /** The reader taps, so his movement is over. What would have been told a moment later is told now, before the tap. */
  readonly rest: () => void;
  readonly close: () => void;
}

/** A finger that pauses for less than this has not come to rest. */
const RESTS_MS = 160;
/** A browser rounds where we put it. */
const NEARLY = 1.5;

/** Puts an empty roll into the host. */
export function createRollScroller(parts: ScrollerParts): RollScroller {
  const { host, slideMs = () => 0, onMove, onRest, onResize } = parts;
  const { element, strip } = buildElements(host);
  /** Where it was put or seen last. */
  let last = 0;
  let resting: ReturnType<typeof setTimeout> | undefined;
  let moving: Animation | undefined;

  const rest = (): void => {
    if (resting === undefined) return;
    clearTimeout(resting);
    resting = undefined;
    onRest();
  };
  element.addEventListener("scroll", () => {
    const { scrollTop } = element;
    // Told late, of a place where we have put it ourselves.
    if (Math.abs(scrollTop - last) < NEARLY) return;
    last = scrollTop;
    clearTimeout(resting);
    resting = setTimeout(rest, RESTS_MS);
    onMove();
  });
  const size: RollScroller["size"] = () => {
    const { clientWidth: width, clientHeight: height } = element;
    return width === 0 || height === 0 ? undefined : { width, height };
  };
  const watcher = new ResizeObserver(() => {
    if (size() === undefined) return;
    element.scrollTop = last; // a browser may forget it while the window is hidden
    onResize();
  });
  watcher.observe(element);
  const moveTo = (top: number): void => {
    element.scrollTop = top;
    last = element.scrollTop;
  };
  /** How far beside its place the roll is still seen. */
  const seenBeside = (): number =>
    moving?.playState === "running" ? new DOMMatrix(getComputedStyle(strip).transform).m42 : 0;

  return {
    ...{ element, strip, size, moveTo, rest },
    top: () => element.scrollTop,
    slideTo: (top) => {
      const [before, beside] = [element.scrollTop, seenBeside()];
      moveTo(top);
      const by = element.scrollTop - before + beside;
      moving?.cancel();
      if (slideMs() > 0 && by !== 0) {
        moving = slideFrom(strip, `translateY(${String(by)}px)`, slideMs());
      }
    },
    close: () => {
      clearTimeout(resting);
      watcher.disconnect();
      element.remove();
    },
  };
}

function buildElements(host: HTMLElement): Pick<RollScroller, "element" | "strip"> {
  const element = document.createElement("div");
  Object.assign(element.style, {
    ...{ position: "relative", width: "100%", height: "100%" },
    ...{ overflowX: "hidden", overflowY: "auto", overscrollBehavior: "contain" },
    // Its bar would lie: nobody knows how long a book is before all of it was laid out. The line of the app tells where one is.
    scrollbarWidth: "none",
    overflowAnchor: "none", // because roll-strip.ts holds the text still itself, the same in every browser
  });
  const strip = document.createElement("div");
  strip.style.position = "relative";
  element.append(strip);
  host.append(element);
  return { element, strip };
}
