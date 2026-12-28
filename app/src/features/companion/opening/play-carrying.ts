// Plays how a book is carried off the shelf that the reader has removed: the hedgehog leaps to it, lifts it over its head and hops out
// of the window with it. With "Undo" it comes back the same way, and puts the book down in its place.
// The browser itself moves everything, as in play-opening.ts: the leaps of the hedgehog are its `transform`, its hops with the book
// their `translate`, so that no piece is moved twice in one way at a time. The shelf below can be used all the while.
import type { CarriedWay, FlightTarget } from "../../../shell/motion/index.ts";
import { findAtHome, landAtHome, setAway } from "./at-home.ts";
import { carrierAt, heldOver, type Stride, strideOut } from "./carrier-place.ts";
import { createCues, type Cues } from "./cues.ts";
import { leap } from "./leap.ts";
import { findPieces, move, type Pieces, putInPlace } from "./pieces.ts";
import { poser } from "./poses.ts";
import { setTable, type Table } from "./set-table.ts";
import type { ThrownStep } from "./thrown.ts";
import { wayUp } from "./way-up.ts";

/** In milliseconds. */
const LEAP_MS = 400;
const LIFT_MS = 180;
const HOP_MS = 210;
const HOME_MS = 420;
/** A little too far, and back. */
const LIFT = "cubic-bezier(0.3, 1.5, 0.6, 1)";

/** A book that was removed just now, or whose removal was taken back. */
export interface CarriedBook {
  readonly cover: Element;
  /** Returns where it is now. One that was removed is nowhere any more. */
  readonly place: () => DOMRect;
  /** Where its cover was when this began. */
  readonly from: FlightTarget;
  readonly lastSeen: { readonly carried: CarriedWay };
}

/**
 * Plays it in this element.
 *
 * @returns The function that ends it at once, wherever it is, and leaves everything on the shelf as it is.
 */
export function playCarrying(
  layer: HTMLElement,
  { cover, place, from, lastSeen: { carried } }: CarriedBook,
  onEnd: () => void,
): () => void {
  const room = { width: window.innerWidth, height: window.innerHeight };
  const pieces = findPieces(layer);
  const figure = carrierAt(from, room);
  const table = { ...setTable(room), figure };
  const home = findAtHome();
  const cues = createCues();
  const stop = (): void => {
    cues.end();
    setAway(home, false);
    setSeen(cover, true);
  };

  layer.dataset["covered"] = "";
  pieces.sky.style.visibility = "hidden";
  putInPlace(pieces, table);
  pieces.front.replaceChildren(cover.cloneNode(true));
  setAway(home, true);
  setSeen(cover, carried === "away");
  const homePlace = home?.getBoundingClientRect();
  const over = PLAYS[carried]({
    pieces,
    cues,
    table,
    from,
    place,
    stride: strideOut(from, figure, room.width),
    way: wayUp(figure, homePlace, room.width),
    home: homePlace,
  });
  cues.after(over, () => {
    stop();
    landAtHome(home);
    onEnd();
  });
  // Whoever touches the shelf goes on with something else, and the touch counts there.
  for (const touch of ["pointerdown", "keydown", "wheel"]) {
    window.addEventListener(touch, onEnd, { capture: true, signal: cues.signal });
  }
  return stop;
}

/** What both ways need. */
interface Way extends Pick<CarriedBook, "from" | "place"> {
  readonly pieces: Pieces;
  readonly cues: Cues;
  readonly table: Table;
  readonly stride: Stride;
  /** The way of the hedgehog from the book up into its boat. */
  readonly way: readonly ThrownStep[];
  /** Its place in the boat. */
  readonly home: DOMRect | undefined;
}

/** Each lets everything move, and returns when it is over. */
const PLAYS: Readonly<Record<CarriedWay, (way: Way) => number>> = {
  away: takeAway,
  back: bringBack,
};

function takeAway({ pieces, cues, table, from, stride, way, home }: Way): number {
  const { book, figure } = pieces;
  const stand = poser(figure);
  stand("comes");
  book.style.transform = onShelf(table, from);
  leap(figure, { steps: way.toReversed(), delay: 0, duration: LEAP_MS });
  // Told now, with its moment: the shelf is drawn anew meanwhile, and a lift that waited for a turn of the script would fall out of
  // step with the leap before it and the hops after it.
  book.animate(
    { transform: [onShelf(table, from), inPaws(table, from)] },
    { delay: LEAP_MS, duration: LIFT_MS, fill: "forwards", easing: LIFT },
  );
  cues.after(LEAP_MS, () => {
    stand("cheers");
  });
  const gone = hopAlong(pieces, stride, { delay: LEAP_MS + LIFT_MS, isBack: false });
  cues.after(gone, () => {
    comeHome(figure, way.at(-1), home);
  });
  return gone + HOME_MS;
}

function bringBack({ pieces, cues, table, from, place, stride, way }: Way): number {
  const { book, figure } = pieces;
  poser(figure)("cheers");
  book.style.transform = inPaws(table, from);
  const there = hopAlong(pieces, stride, { delay: 0, isBack: true });
  cues.after(there, () => {
    book.animate(
      { transform: [inPaws(table, from), onShelf(table, place())] },
      { duration: LIFT_MS, fill: "forwards", easing: LIFT },
    );
    leap(figure, { steps: way, delay: LIFT_MS, duration: HOME_MS });
  });
  return there + LIFT_MS + HOME_MS;
}

/** The book in its place on the shelf. */
const onShelf = ({ book }: Table, { left, top, width }: FlightTarget): string =>
  `${move(left - book.left, top - book.top)} scale(${(width / book.width).toFixed(4)})`;

/** The book over the head of the hedgehog, as large as on the shelf. */
function inPaws(table: Table, { width }: FlightTarget): string {
  const size = width / table.book.width;
  const { x, y } = heldOver(table.figure, table.book, size);
  return `${move(x, y)} scale(${size.toFixed(4)})`;
}

/** The place on the shelf stays empty as long as its book is on the way there. */
function setSeen(cover: Element, isSeen: boolean): void {
  if (!(cover instanceof HTMLElement)) return;
  if (isSeen) cover.style.removeProperty("opacity");
  else cover.style.setProperty("opacity", "0");
}

interface Along {
  readonly delay: number;
  /** Whether they come from outside. */
  readonly isBack: boolean;
}

/** Lets the hedgehog hop out of the window with the book, or in. Returns when they are there. */
function hopAlong(
  { book, figure }: Pieces,
  { far, hops, high }: Stride,
  { delay, isBack }: Along,
): number {
  const steps = Array.from({ length: hops * 2 + 1 }, (_, at) => {
    const isUp = at % 2 === 1;
    return {
      translate: `${((far * at) / (hops * 2)).toFixed(1)}px ${isUp ? (-high).toFixed(1) : "0"}px`,
      easing: isUp ? "cubic-bezier(0.5, 0, 0.8, 0.5)" : "cubic-bezier(0.2, 0.5, 0.5, 1)",
    };
  });
  const duration = hops * HOP_MS;
  const frames = isBack
    ? steps.map((step, at) => ({ ...step, translate: steps.at(-1 - at)?.translate ?? "none" }))
    : steps;
  for (const piece of [book, figure]) piece.animate(frames, { delay, duration, fill: "both" });
  return delay + duration;
}

/** It comes home without the book, from the edge of the window beside its boat. */
function comeHome(
  figure: HTMLElement,
  seat: ThrownStep | undefined,
  home: DOMRect | undefined,
): void {
  for (const animation of figure.getAnimations()) animation.cancel();
  figure.style.visibility = seat && home ? "visible" : "hidden";
  if (!seat || !home) return;
  const beside = window.innerWidth - home.left;
  leap(figure, {
    steps: [0, 0.25, 0.5, 0.75, 1].map((part) => ({
      x: seat.x + beside * (1 - part),
      y: seat.y - home.height * 1.4 * part * (1 - part),
      size: seat.size,
      part,
    })),
    delay: 0,
    duration: HOME_MS,
  });
}
