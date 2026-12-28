// Plays how a recording is put back: the cover comes out of the player, the hedgehog takes its headphones off and leaps back up into its
// boat. While the sound goes on, it keeps them on and listens there (boat-listener.tsx): leaving the player stops nothing. The
// shelf below can be used all the while.
import type { FlightTarget } from "../../../shell/motion/index.ts";
import { findAtHome, landAtHome, setAway } from "../opening/at-home.ts";
import { leap } from "../opening/leap.ts";
import { takeFinished } from "../feasts/finished-now.ts";
import { liftTrophy, TROPHY_MS } from "../feasts/trophy.ts";
import { putInPlace } from "../opening/pieces.ts";
import { putBack } from "../opening/play-closing.ts";
import { setTable, type Table } from "../opening/set-table.ts";
import { createCues } from "../opening/cues.ts";
import {
  findListeningPieces,
  hum,
  type ListeningPieces,
  inPlayer,
  ON_TABLE,
  poserOf,
  takeOff,
} from "./listening-pieces.ts";
import { wayUp } from "../opening/way-up.ts";

/** In milliseconds from the moment at which the player is left. */
const COMES_MS = 260;
const TAKES_OFF = 260;
const TAKE_OFF_MS = 130;
const LEAP_MS = 420;
/** It leaps then, with the headphones or without them. */
const LEAPS = 480;

const COME = "cubic-bezier(0.25, 0.6, 0.2, 1)";

/** A recording whose player was closed just now. */
export interface ClosedPlayer {
  /** Its cover on the shelf. */
  readonly cover: Element;
  /** Returns where that is now. */
  readonly place: () => DOMRect;
  /** Where the cover was in the player. */
  readonly from: FlightTarget;
  /** Whether the sound goes on. */
  readonly lastSeen: { readonly isPlaying: boolean };
}

/**
 * Plays it in this element.
 *
 * @returns The function that ends it at once, wherever it is, and leaves everything on the shelf as it was.
 */
export function playTakingOff(
  layer: HTMLElement,
  { cover, place, from, lastSeen: { isPlaying } }: ClosedPlayer,
  onEnd: () => void,
): () => void {
  const table = setTable({ width: window.innerWidth, height: window.innerHeight });
  const pieces = findListeningPieces(layer);
  const stand = poserOf(pieces);
  const home = findAtHome();
  const cues = createCues();
  const stop = (): void => {
    cues.end();
    setAway(home, false);
  };

  putInPlace(pieces, table);
  pieces.front.replaceChildren(cover.cloneNode(true));
  layer.dataset["passes"] = "";
  const comes = comeOut(pieces, inPlayer(table.book, from));
  if (isPlaying) {
    stand("hums");
    hum(pieces);
  } else {
    stand("hears");
    takeOff(pieces, { at: TAKES_OFF, duration: TAKE_OFF_MS });
    cues.after(TAKES_OFF, () => {
      stand("comes");
    });
  }
  setAway(home, true);
  cues.after(LEAPS, () => {
    // By the clock the cover lies on the table. On a busy page its way out of the player began late and may not be over, and beside
    // it the browser would not move the cover by itself on its way back (one animation for each box and property:
    // docs/DECISIONS.md, 2026-12-28). So that way ends here.
    comes.cancel();
    const isTrophy = takeFinished() && !isPlaying;
    if (isTrophy) stand("cheers");
    const leaps = leapHome({ layer, pieces, table, home }, isTrophy);
    cues.after(leaps, () => {
      putBack(pieces.book, table, place());
    });
    cues.after(leaps + LEAP_MS, () => {
      stop();
      landAtHome(home);
      onEnd();
    });
  });
  // Whoever touches the shelf goes on with something else, and the touch counts there.
  for (const touch of ["pointerdown", "keydown", "wheel"]) {
    window.addEventListener(touch, onEnd, { capture: true, signal: cues.signal });
  }
  return stop;
}

/** The cover comes out of the player onto the table, and what lay over the shelf goes. Returns the way of the cover. */
function comeOut({ sky, book, figure }: ListeningPieces, from: Keyframe): Animation {
  const come = { duration: COMES_MS, easing: COME, fill: "both" } as const;
  sky.animate({ opacity: [1, 0] }, { ...come, easing: "ease-in" });
  figure.animate({ opacity: [0, 1] }, { duration: 120, fill: "both" });
  return book.animate([from, ON_TABLE], come);
}

interface Stage {
  readonly layer: HTMLElement;
  readonly pieces: ListeningPieces;
  readonly table: Table;
  readonly home: HTMLElement | null;
}

/**
 * Lets the hedgehog leap up into its boat; with a recording that was heard to its end, after it has held that up.
 *
 * @returns After how many milliseconds it leaps.
 */
function leapHome({ layer, pieces, table, home }: Stage, isTrophy: boolean): number {
  const figure = isTrophy ? liftTrophy(layer, { ...pieces, table }) : table.figure;
  const leaps = isTrophy ? TROPHY_MS : 0;
  // The leap waits in its first place until it begins, so the hedgehog stands in the middle at once, and the slide that trophy.ts
  // gives it there was never seen here. That slide ends: two animations that move one box in the same way are both left to the
  // page, and the leap would be drawn anew in every frame (docs/DECISIONS.md, 2026-12-28).
  if (isTrophy) endMoves(pieces.figure);
  leap(pieces.figure, {
    steps: wayUp(figure, home?.getBoundingClientRect(), window.innerWidth),
    delay: leaps,
    duration: LEAP_MS,
  });
  return leaps;
}

/** Ends what moves a box by `transform` and has not come to its end. */
function endMoves(box: HTMLElement): void {
  for (const moving of box.getAnimations()) {
    const { effect } = moving;
    const frames = effect instanceof KeyframeEffect ? effect.getKeyframes() : [];
    if (moving.playState !== "finished" && frames.some((frame) => "transform" in frame)) {
      moving.cancel();
    }
  }
}
