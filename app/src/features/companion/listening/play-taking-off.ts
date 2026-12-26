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
import { poser } from "../opening/poses.ts";
import { setTable } from "../opening/set-table.ts";
import { createCues } from "../opening/cues.ts";
import {
  findListeningPieces,
  hum,
  moveHeadphones,
  inPlayer,
  ON_TABLE,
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
  const stand = poser(pieces.figure);
  const home = findAtHome();
  const cues = createCues();
  const stop = (): void => {
    cues.end();
    setAway(home, false);
  };

  putInPlace(pieces, table);
  pieces.front.replaceChildren(cover.cloneNode(true));
  layer.dataset["passes"] = "";
  const come = { duration: COMES_MS, easing: COME, fill: "both" } as const;
  pieces.sky.animate({ opacity: [1, 0] }, { ...come, easing: "ease-in" });
  pieces.book.animate([inPlayer(table.book, from), ON_TABLE], come);
  pieces.figure.animate({ opacity: [0, 1] }, { duration: 120, fill: "both" });
  if (isPlaying) {
    stand("hums");
    hum(pieces);
  } else {
    stand("hears");
    cues.after(TAKES_OFF, () => {
      stand("comes");
      moveHeadphones(pieces, { on: false, duration: TAKE_OFF_MS });
    });
  }
  setAway(home, true);
  cues.after(LEAPS, () => {
    const isTrophy = takeFinished() && !isPlaying;
    if (isTrophy) stand("cheers");
    const figure = isTrophy ? liftTrophy(layer, { ...pieces, table }) : table.figure;
    const leaps = isTrophy ? TROPHY_MS : 0;
    cues.after(leaps, () => {
      putBack(pieces.book, table, place());
    });
    leap(pieces.figure, {
      steps: wayUp(figure, home?.getBoundingClientRect(), window.innerWidth),
      delay: leaps,
      duration: LEAP_MS,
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
