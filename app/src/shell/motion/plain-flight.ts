// A cover that grows out of its place on the shelf and swings open like that of a book, without anybody who opens it. It lies over
// everything and takes no touch, so the page below it can be read and turned before it is gone.
import type { Flight, FlightTarget, Lift } from "./flight.ts";

/** So long the cover grows, and so long it swings open. */
const GROW_MS = 380;
const SWING_MS = 340;
/** It grows for so long at least before it opens: at once, nobody would see where it came from. */
const FIRST_MS = 170;
/** A page that is not there by then is told of by the screen, and nothing may lie over that. */
const LONGEST_WAIT_MS = 900;

const GROW = "cubic-bezier(0.3, 0.7, 0.2, 1)";
const SWING = "cubic-bezier(0.45, 0, 0.6, 1)";

/** A cover that has a page to open on. */
interface PageLift extends Lift {
  readonly target: FlightTarget;
}

/** Plays it when nobody else does, as while the hedgehog is off or not there yet. It takes no touch. */
export function flyPlainly({ cover, place, target, onCovered, onEnd }: PageLift): Flight {
  onCovered();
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
    swing?.cancel(); // or it would end a second time
    layer.remove();
    onEnd();
  }
  return { open, end };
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
