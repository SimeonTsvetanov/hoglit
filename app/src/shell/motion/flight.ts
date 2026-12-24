// The cover that grows out of its place on the shelf and swings open like that of a book. It lies over everything and takes no
// touch, so the page below it can be read and turned before it is gone.
import { isStill } from "../look/index.ts";

/** Where the cover lands, in CSS pixels of the window: the page of the book. Its left edge is the spine. */
export interface FlightTarget {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** So long the cover grows, and so long it swings open. */
const GROW_MS = 380;
const SWING_MS = 340;
/** It grows for so long at least before it opens: at once, nobody would see where it came from. */
const FIRST_MS = 170;
/** A page that is not there by then is told of by the screen, and nothing may lie over that. */
const LONGEST_WAIT_MS = 900;

const GROW = "cubic-bezier(0.3, 0.7, 0.2, 1)";
const SWING = "cubic-bezier(0.45, 0, 0.6, 1)";

/** The cover on its way. There is only ever one. */
interface Flight {
  /** Lets it swing open. A second call does nothing. */
  readonly open: () => void;
  /** Takes it away at once. */
  readonly end: () => void;
}

let flight: Flight | undefined;

/**
 * Lifts a cover off its place and lets it grow until it fills the page. It waits there until `openCover`, and not longer than
 * 0.9 seconds. Nothing happens when nothing may move, or when there is no cover.
 *
 * @param cover - Stays where it is: what flies is a copy.
 *
 * @example
 * liftCover(event.currentTarget, page); // on the shelf
 * openCover(); // in the reader, as soon as the first page is there
 */
export function liftCover(cover: Element | null, target: FlightTarget): void {
  flight?.end();
  if (cover === null || isStill()) return;
  const place = cover.getBoundingClientRect();
  if (place.width === 0 || place.height === 0) return;
  flight = fly(cover, place, target);
}

/** Lets the cover swing open, once it has grown for a moment. Without one nothing happens. */
export function openCover(): void {
  flight?.open();
}

/** Takes the cover away at once: there is no page to open it for. */
export function dropCover(): void {
  flight?.end();
}

function fly(cover: Element, place: DOMRect, target: FlightTarget): Flight {
  const { layer, book, front } = drawCopy(cover, place);
  // As wide or as high as the page, whichever is more, with the spine on its left edge.
  const scale = Math.max(target.width / place.width, target.height / place.height);
  const x = target.left - place.left;
  const y = target.top + (target.height - place.height * scale) / 2 - place.top;
  const landed = `translate(${String(x)}px, ${String(y)}px) scale(${String(scale)})`;
  book.animate([{ transform: "none" }, { transform: landed }], {
    duration: GROW_MS,
    easing: GROW,
    fill: "forwards",
  });
  const startedAt = performance.now();
  const wait = setTimeout(open, LONGEST_WAIT_MS);
  let swing: Animation | undefined;

  function open(): void {
    if (swing !== undefined) return;
    clearTimeout(wait);
    swing = front.animate(
      [
        { transform: "rotateY(0deg)", opacity: 1 },
        { transform: "rotateY(-62deg)", opacity: 1, offset: 0.7 },
        { transform: "rotateY(-92deg)", opacity: 0 },
      ],
      {
        delay: Math.max(0, FIRST_MS - (performance.now() - startedAt)),
        duration: SWING_MS,
        easing: SWING,
        fill: "forwards",
      },
    );
    swing.addEventListener("finish", end);
  }
  function end(): void {
    clearTimeout(wait);
    window.removeEventListener("popstate", end);
    layer.remove();
    if (flight === own) flight = undefined;
  }
  window.addEventListener("popstate", end); // Back, before the book was open
  const own: Flight = { open, end };
  return own;
}

/** Not in a style file, because Node loads the door of this module too. */
const LAYER = {
  position: "fixed",
  inset: "0",
  zIndex: "10",
  overflow: "hidden",
  pointerEvents: "none",
};
/** The spine and the upper edge stay while it grows. The front comes towards the reader as it opens. */
const BOOK = { position: "absolute", transformOrigin: "0 0", perspective: "24rem" };
const FRONT = { blockSize: "100%", transformOrigin: "0 50%", backfaceVisibility: "hidden" };

/** Draws the cover once more, exactly over itself. Nobody can touch it, and no screen reader finds it. */
function drawCopy(cover: Element, { left, top, width, height }: DOMRect) {
  const make = (style: Partial<CSSStyleDeclaration>): HTMLElement => {
    const part = document.createElement("div");
    Object.assign(part.style, style);
    return part;
  };
  const px = (length: number): string => `${String(length)}px`;
  const place = { left: px(left), top: px(top), width: px(width), height: px(height) };
  const [layer, book, front] = [make(LAYER), make({ ...BOOK, ...place }), make(FRONT)];
  layer.className = "flight"; // for whoever looks for it in the tools of the browser, and for the tests
  layer.setAttribute("aria-hidden", "true");
  front.append(cover.cloneNode(true));
  book.append(front);
  layer.append(book);
  document.body.append(layer);
  return { layer, book, front };
}
