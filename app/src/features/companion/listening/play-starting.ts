// Plays how a recording is started: the hedgehog leaps out of its boat, puts its headphones on and presses the button on the cover, which
// goes on to its place in the player. The sound begins as the button gives way. The browser itself moves everything, as in
// ../opening/play-opening.ts.
import type { Flight, Lift, SoundStage } from "../../../shell/motion/index.ts";
import { findAtHome, setAway } from "../opening/at-home.ts";
import { leap } from "../opening/leap.ts";
import { putInPlace } from "../opening/pieces.ts";
import { land } from "../opening/play-opening.ts";
import { poser } from "../opening/poses.ts";
import { setTable } from "../opening/set-table.ts";
import { createCues } from "../opening/cues.ts";
import {
  findListeningPieces,
  holdUp,
  hum,
  type ListeningPieces,
  moveHeadphones,
  inPlayer,
  ON_TABLE,
  press,
} from "./listening-pieces.ts";
import { wayUp } from "../opening/way-up.ts";

/** In milliseconds from the tap. */
const COVERED = 150;
const COMES = 40;
const LANDS = 420;
const READY = 640;
/** In milliseconds from the moment at which the paw goes to the button. */
const SOUNDS = 110;
const HUMS = 230;
const LEAVES = 620;

const PUT_ON_MS = 130;
const LEAVE_MS = 300;
/** A recording that is not there by then is told of by its screen, and nothing may lie over that. */
const LONGEST_WAIT_MS = 6000;

const LEAVE = "cubic-bezier(0.4, 0, 0.2, 1)";

/** Plays it in this element. */
export function playStarting(layer: HTMLElement, lift: Lift): Flight {
  const { cues, pieces, stand, home, book } = bringIn(layer, lift);
  let stage: SoundStage | undefined;
  let state: "covering" | "coming" | "waiting" | "sounding" | "over" = "covering";

  const end = (): void => {
    if (state === "over") return;
    state = "over";
    cues.end();
    setAway(home, false);
    lift.onEnd();
  };
  const covered = (): void => {
    if (state !== "covering") return;
    state = "coming";
    layer.dataset["covered"] = "";
    lift.onCovered();
  };
  /** Whoever taps wants to hear it at once. */
  const hurry = (): void => {
    covered();
    const next = state === "sounding" ? undefined : stage;
    end();
    next?.begin();
  };
  const startIt = (): void => {
    if (state !== "waiting" || stage === undefined) return;
    state = "coming"; // until the button gives way, a tap still lets the sound begin
    stand("presses");
    cues.after(SOUNDS, () => {
      state = "sounding";
      press(pieces);
      layer.dataset["sounds"] = "";
      stage?.begin();
    });
    cues.after(HUMS, () => {
      stand("hums");
      hum(pieces);
    });
    cues.after(LEAVES, () => {
      const target = stage?.place();
      if (target === undefined || target.width === 0) end();
      else goOn(pieces, inPlayer(book, target)).addEventListener("finish", end);
    });
  };

  cues.after(COVERED, covered);
  cues.after(READY, () => {
    state = "waiting";
    startIt();
  });
  cues.after(LONGEST_WAIT_MS, () => {
    if (stage === undefined) end();
  });
  listenForHurry(layer, { hurry, end, signal: cues.signal });
  return {
    start: (next) => {
      stage = next;
      startIt();
    },
    end,
  };
}

/** Lets the cover fly to the table and the hedgehog leap out of its boat, and puts the headphones on. */
function bringIn(layer: HTMLElement, { cover, place }: Lift) {
  const cues = createCues();
  const table = setTable({ width: window.innerWidth, height: window.innerHeight });
  const pieces = findListeningPieces(layer);
  const stand = poser(pieces.figure);
  const home = findAtHome();
  putInPlace(pieces, table);
  pieces.front.replaceChildren(cover.cloneNode(true));
  stand("comes");
  holdUp(pieces);
  land(pieces, { table, place, covered: COVERED });
  leap(pieces.figure, {
    steps: wayUp(table.figure, home?.getBoundingClientRect(), window.innerWidth).toReversed(),
    delay: COMES,
    duration: LANDS - COMES,
  });
  setAway(home, true);
  cues.after(LANDS, () => {
    moveHeadphones(pieces, { on: true, duration: PUT_ON_MS });
  });
  cues.after(LANDS + PUT_ON_MS * 0.7, () => {
    stand("hears");
  });
  return { cues, pieces, stand, home, book: table.book };
}

interface Hurry {
  readonly hurry: () => void;
  readonly end: () => void;
  readonly signal: AbortSignal;
}

/** A tap or a key goes past the scene. Escape closes the player, so there is nothing to be heard. */
function listenForHurry(layer: HTMLElement, { hurry, end, signal }: Hurry): void {
  const hearKey = ({ key, repeat }: KeyboardEvent): void => {
    if (repeat) return;
    if (key === "Escape") end();
    else hurry();
  };
  layer.addEventListener("click", hurry, { signal });
  window.addEventListener("keydown", hearKey, { capture: true, signal });
}

/** The cover goes to its place in the player, and what lay over that goes. */
function goOn({ sky, book, button, figure }: ListeningPieces, target: Keyframe): Animation {
  const way = { duration: LEAVE_MS, easing: LEAVE, fill: "forwards" } as const;
  sky.animate({ opacity: [1, 0] }, way);
  button.animate({ opacity: [1, 0] }, { ...way, duration: LEAVE_MS * 0.5 });
  figure.animate(
    { transform: ["none", "translate(20%, 60%) scale(0.8)"], opacity: [1, 0] },
    { ...way, duration: LEAVE_MS * 0.8 },
  );
  book.animate({ opacity: [1, 1, 0], offset: [0, 0.75, 1] }, way);
  return book.animate([ON_TABLE, target], way);
}
