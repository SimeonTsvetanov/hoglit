// The way of a cover from the shelf into its book, and back. The shelf lifts it, the reading screen opens it as soon as there is a page,
// the player starts it as soon as the recording can be heard, and the shelf puts it back; somebody shows how: the hedgehog, or nobody in particular (./plain-flight.ts).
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
  /** The page on which it opens. Missing for a recording, which has none: its player says where the cover goes ({@link SoundStage}). */
  readonly target: FlightTarget | undefined;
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

/** The player, when its recording can be heard. */
export interface SoundStage {
  /** Returns where its cover is now. */
  readonly place: () => FlightTarget;
  /** Lets the sound begin. */
  readonly begin: () => void;
}

/** The cover on its way. There is only ever one. */
export interface Flight {
  /** Opens the cover of a text: the page is there, and has this colour. A second call does nothing. */
  readonly open?: (paper: ShownColour) => void;
  /** Starts a recording: whoever shows it calls `begin` once, at the moment at which it is seen. With a second call the later stage counts. */
  readonly start?: (stage: SoundStage) => void;
  /** Takes it away at once. */
  readonly end: () => void;
}

/** Shows a cover on its way, or returns `undefined` when it cannot just now, or not one of this kind. */
export type FlightPlayer = (lift: Lift) => Flight | undefined;

/** Where a book goes that was not open: it is removed from the shelf, or its removal is taken back. */
export type CarriedWay = "away" | "back";

/** What was seen of a book when it was closed: the colour of its page, or whether its recording plays on. Or it was not open at all. */
type LastSeen =
  | { readonly paper: ShownColour }
  | { readonly isPlaying: boolean }
  | { readonly carried: CarriedWay };

/** A book that is put back on the shelf, or carried off it. */
export interface Landing {
  /** Its cover on the shelf. It stays where it is: what flies is a copy. */
  readonly cover: Element;
  /** Returns where that is now: the shelf moves a book to the front that was just opened for the first time. */
  readonly place: () => DOMRect;
  /** Where the page was, or the cover in the player, or on the shelf when it is carried off. */
  readonly from: FlightTarget;
  readonly lastSeen: LastSeen;
  /** To be called when nothing is shown any more. Once more does no harm. */
  readonly onEnd: () => void;
}

/** Shows how a book is put back. Whatever it shows takes no touch: the shelf below can be used at once. */
export type LandingPlayer = (landing: Landing) => Pick<Flight, "end"> | undefined;

let flight: Flight | undefined;
const players = new Set<FlightPlayer>();
const landingPlayers = new Set<LandingPlayer>();
/** Whether a recording was taken off the shelf, and its sound has not begun yet. */
let isToSound = false;
/** What is seen of the open book, until it is put back. Missing while nothing of it has been there. */
let shown: { readonly lastSeen: LastSeen; readonly from?: FlightTarget } | undefined;

/** Asks one after the other, until somebody shows it. */
function firstOf<Way, Shown>(
  all: ReadonlySet<(way: Way) => Shown | undefined>,
  way: Way,
): Shown | undefined {
  for (const play of all) {
    const own = play(way);
    if (own !== undefined) return own;
  }
  return undefined;
}

/** Tells whether a cover is on its way just now, from the shelf or back. */
export const isCoverOnWay = (): boolean => flight !== undefined;

/**
 * Lets somebody else show the covers on their way, instead of the plain flight.
 *
 * @returns The function that ends this. A cover that is on its way comes to its own end.
 */
export function playFlightsWith(next: FlightPlayer): () => void {
  players.add(next);
  return () => {
    players.delete(next);
  };
}

/**
 * Lets somebody show how a book is put back. Without anybody it is simply there.
 *
 * @returns The function that ends this.
 */
export function playLandingsWith(next: LandingPlayer): () => void {
  landingPlayers.add(next);
  return () => {
    landingPlayers.delete(next);
  };
}

/**
 * Lifts a cover off its place and lets it fly to where its book opens. It waits there until `openCover`. When nothing may move,
 * or when there is no cover, nothing is shown.
 *
 * @param target - The page on which it opens. `undefined` for a recording: then it flies only when somebody shows how it is started.
 * @example
 * liftCover(cover, bookPage(), { open, isOpen: () => isScreenOpen("full.reader") }); // on the shelf
 * openCover("paper"); // in the reader, as soon as the first page is there
 */
export function liftCover(
  cover: Element | null,
  target: FlightTarget | undefined,
  { open, isOpen }: FlightScreen,
): void {
  flight?.end();
  shown = undefined;
  isToSound = target === undefined;
  const place = cover?.getBoundingClientRect();
  if (!cover || !place || place.width === 0 || place.height === 0 || isStill()) {
    open();
    return;
  }
  const lookBack = (): void => {
    if (!isOpen()) own?.end();
  };
  const onEnd = (): void => {
    window.removeEventListener("popstate", lookBack);
    if (flight === own) flight = undefined;
  };
  window.addEventListener("popstate", lookBack); // after that of the open screens, which knows by then
  const lift: Lift = { cover, place, target, onCovered: open, onEnd };
  const own = firstOf(players, lift) ?? (target && flyPlainly({ ...lift, target }));
  flight = own;
  if (own !== undefined) return;
  onEnd();
  open();
}

/**
 * Lets the cover open on a page of this colour. Without a cover on its way it is only kept for {@link landCover}, so call it again
 * when the page gets another colour.
 */
export function openCover(paper: ShownColour): void {
  shown = { lastSeen: { paper } };
  flight?.open?.(paper);
}

/**
 * Lets the sound of a recording begin that was just taken off the shelf: when it is seen how it is started, or at once without a
 * cover on its way. One that is opened from elsewhere stays as it is, and so does one that a loaded page shows: no browser lets a
 * page sound before it was touched.
 *
 * @example
 * startSound({ place: () => cover.getBoundingClientRect(), begin: () => listening.play() }); // in the player
 */
export function startSound(stage: SoundStage): void {
  if (!isToSound) return;
  isToSound = false;
  if (flight?.start) flight.start(stage);
  else stage.begin();
}

/** Remembers the player that is about to go, for {@link landCover}. */
export function leaveSound(from: FlightTarget, isPlaying: boolean): void {
  shown = { lastSeen: { isPlaying }, from };
}

/** Takes the cover away at once: there is nothing to open it for. */
export function dropCover(): void {
  shown = undefined;
  isToSound = false;
  flight?.end();
}

/**
 * Shows how the book that was just closed is put back on the shelf. Nothing is shown when nothing of it was there, when nothing may
 * move, or when its cover is not on the shelf.
 *
 * @param findCover - Finds its cover on the shelf, as often as it is asked.
 * @param page - Where a page is. A player has said itself where its cover was.
 * @returns The function that ends it at once: the book is open again, or the shelf is gone.
 */
export function landCover(findCover: () => Element | null, page: FlightTarget): () => void {
  const cover = findCover();
  flight?.end();
  const last = shown;
  shown = undefined;
  const hasPlace = cover !== null && cover.getBoundingClientRect().width > 0;
  if (!hasPlace || last === undefined || isStill()) {
    return () => undefined;
  }
  const onEnd = (): void => {
    if (flight === own) flight = undefined;
  };
  const own = firstOf(landingPlayers, {
    cover,
    place: () => (findCover() ?? cover).getBoundingClientRect(),
    from: last.from ?? page,
    lastSeen: last.lastSeen,
    onEnd,
  });
  flight = own;
  return () => {
    if (flight === own) own?.end();
  };
}

/**
 * Shows how a book is carried off the shelf, or back to its place there. Call it for a book that goes while its cover is still there,
 * and for one that comes back as soon as it is there again. Nothing is shown when its cover is out of sight.
 *
 * @example
 * carryCover("away", () => coverOnShelf(bookId));
 * hideBook(bookId, true);
 */
export function carryCover(carried: CarriedWay, findCover: () => Element | null): void {
  const from = findCover()?.getBoundingClientRect();
  if (from === undefined || from.bottom <= 0 || from.top >= window.innerHeight) return;
  shown = { lastSeen: { carried } };
  landCover(findCover, from);
}
