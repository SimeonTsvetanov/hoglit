// The way of a cover from the shelf into its book. The shelf lifts it, the reading screen opens it as soon as there is a page, and
// between them somebody shows how: the hedgehog, or nobody in particular (./plain-flight.ts).
import { isStill, type ShownColour } from "../look/index.ts";
import { flyPlainly } from "./plain-flight.ts";

/** Where the cover lands, in CSS pixels of the window: the page of the book. Its left edge is the spine. */
export interface FlightTarget {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** A cover that is lifted off its place. */
export interface Lift {
  /** Stays where it is: what flies is a copy. */
  readonly cover: Element;
  readonly place: DOMRect;
  readonly target: FlightTarget;
  /** To be called once the shelf may go away below what is shown. */
  readonly onCovered: () => void;
  /** To be called once, when nothing is shown any more. */
  readonly onEnd: () => void;
}

/** What the flight has to know of the screen that it leads to. */
export interface FlightScreen {
  /** Opens it. Called at once, or as soon as the shelf is out of sight; never when the reader went back before. */
  readonly open: () => void;
  /** Whether it is open now. Asked when the history has moved: that is a Back of the reader, or a sheet that has just closed. */
  readonly isOpen: () => boolean;
}

/** The cover on its way. There is only ever one. */
export interface Flight {
  /** Opens it: the page is there, and has this colour. A second call does nothing. */
  readonly open: (paper: ShownColour) => void;
  /** Takes it away at once. */
  readonly end: () => void;
}

/** Shows a cover on its way, or returns `undefined` when it cannot just now. */
export type FlightPlayer = (lift: Lift) => Flight | undefined;

let flight: Flight | undefined;
let player: FlightPlayer | undefined;

/**
 * Lets somebody else show the covers on their way, instead of the plain flight.
 *
 * @returns The function that ends this. A cover that is on its way comes to its own end.
 */
export function playFlightsWith(next: FlightPlayer): () => void {
  player = next;
  return () => {
    if (player === next) player = undefined;
  };
}

/**
 * Lifts a cover off its place and lets it fly to where its book opens. It waits there until `openCover`. When nothing may move,
 * or when there is no cover, nothing is shown.
 *
 * @example
 * liftCover(cover, bookPage(), { open, isOpen: () => isScreenOpen("full.reader") }); // on the shelf
 * openCover("paper"); // in the reader, as soon as the first page is there
 */
export function liftCover(
  cover: Element | null,
  target: FlightTarget,
  { open, isOpen }: FlightScreen,
): void {
  flight?.end();
  const place = cover?.getBoundingClientRect();
  if (!cover || !place || place.width === 0 || place.height === 0 || isStill()) {
    open();
    return;
  }
  const lookBack = (): void => {
    if (!isOpen()) own.end();
  };
  const onEnd = (): void => {
    window.removeEventListener("popstate", lookBack);
    if (flight === own) flight = undefined;
  };
  window.addEventListener("popstate", lookBack); // after that of the open screens, which knows by then
  const lift: Lift = { cover, place, target, onCovered: open, onEnd };
  const own = player?.(lift) ?? flyPlainly(lift);
  flight = own;
}

/** Lets the cover open on a page of this colour. Without a cover on its way nothing happens. */
export function openCover(paper: ShownColour): void {
  flight?.open(paper);
}

/** Takes the cover away at once: there is no page to open it for. */
export function dropCover(): void {
  flight?.end();
}
