// Plays how the hedgehog goes into its room: it leaps out of its boat to the round door, knocks as long as the room is not there, and
// goes in; the reader goes with it, through the door. The browser itself moves everything, as in ../opening/play-opening.ts: the
// room is unpacked at that very moment.
import { findAtHome, landAtHome, setAway } from "../opening/at-home.ts";
import { type Cues, createCues } from "../opening/cues.ts";
import { leap } from "../opening/leap.ts";
import { poser } from "../opening/poses.ts";
import { wayUp } from "../opening/way-up.ts";

/** In milliseconds from the tap. */
const COVERED = 170;
const COMES = 40;
const LANDS = 430;
/** In milliseconds from the moment at which the door begins to open. */
const GOES = 170;

const SWING_MS = 380;
const GO_MS = 480;
const KNOCK_MS = 1100;

const THROUGH = "cubic-bezier(0.55, 0, 0.35, 1)";
/** So far the door opens, in degrees, and so near to it the eye is, by its own width. */
const OPEN = -112;
const EYE = 4;
/** How small the room is while it is seen through the door. */
const FAR = 0.82;

/** The scene while it is played. */
export interface Entering {
  /** The room is there: the hedgehog goes in as soon as it stands at the door. A second call does nothing. */
  readonly open: () => void;
  /** Ends it at once, wherever it is, and leaves everything as it was. */
  readonly end: () => void;
}

/** The pieces that move, each as a whole. */
type Pieces = Readonly<Record<"glow" | "front" | "door" | "figure", HTMLElement>>;

function findPieces(layer: HTMLElement): Pieces {
  const find = (name: string): HTMLElement => {
    const piece = layer.querySelector<HTMLElement>(`.entering-${name}`);
    if (piece === null) throw new Error(`burrow.tsx draws no .entering-${name}: add it there.`);
    return piece;
  };
  return { glow: find("glow"), front: find("front"), door: find("door"), figure: find("figure") };
}

const roomOf = (layer: Element): Element | null => layer.closest(".entering-page");

/** Finds the hedgehog that sits in the room. */
const onRug = (layer: Element): SVGSVGElement | null =>
  roomOf(layer)?.querySelector<SVGSVGElement>(".room-hedgehog") ?? null;

/**
 * Plays it in this element. A tap goes past it once the room is there.
 *
 * @param onIn - Called once, when the hedgehog sits on its rug and nothing may lie over the room any more.
 */
export function playEntering(layer: HTMLElement, onIn: () => void): Entering {
  const pieces = findPieces(layer);
  const stand = poser(pieces.figure);
  const home = findAtHome();
  const cues = createCues();
  let state: "coming" | "waiting" | "going" | "over" = "coming";
  let isThere = false;
  let stopKnocking = (): void => undefined;

  const end = (): void => {
    state = "over";
    cues.end();
    setAway(home, false);
  };
  const arrive = (): void => {
    if (state === "over") return;
    end();
    onIn();
  };
  const go = (): void => {
    if (state !== "waiting" || !isThere) return;
    state = "going";
    stopKnocking();
    stand("cheers");
    swing(pieces);
    cues.after(GOES, () => {
      goThrough(layer, pieces).addEventListener("finish", () => {
        const rug = onRug(layer); // the scene is gone with the next line
        arrive();
        landAtHome(rug);
      });
    });
  };

  stand("comes");
  come(pieces, home);
  hide(layer, home, cues);
  cues.after(LANDS, () => {
    state = "waiting";
    if (isThere) go();
    else {
      stand("presses");
      stopKnocking = knock(pieces);
    }
  });
  layer.addEventListener(
    "click",
    () => {
      if (isThere) arrive();
    },
    { signal: cues.signal },
  );
  return {
    open: () => {
      isThere = true;
      go();
    },
    end,
  };
}

/** The hill comes over the shelf, and the hedgehog leaps out of its boat onto the step. */
function come({ front, glow, figure }: Pieces, home: Element | null): void {
  for (const piece of [front, glow]) {
    piece.animate({ opacity: [0, 1] }, { duration: COVERED, fill: "both" });
  }
  leap(figure, {
    steps: wayUp(
      figure.getBoundingClientRect(),
      home?.getBoundingClientRect(),
      window.innerWidth,
    ).toReversed(),
    delay: COMES,
    duration: LANDS - COMES,
  });
}

/** Its place in the boat is empty, and the room may be seen once the hill hides the shelf. */
function hide(layer: HTMLElement, home: SVGSVGElement | null, cues: Cues): void {
  setAway(home, true);
  cues.after(COVERED, () => {
    layer.dataset["covered"] = "";
  });
}

/** Knocks twice, waits a little, and knocks again. The door gives way each time. Returns what ends it. */
function knock({ figure, door }: Pieces): () => void {
  const often = { duration: KNOCK_MS, iterations: Infinity, easing: "ease-in-out" } as const;
  const offset = [0, 0.1, 0.2, 0.3, 0.4, 1];
  const leaning = ["0deg", "-7deg", "0deg", "-7deg", "0deg", "0deg"];
  const both = [
    figure.animate({ rotate: leaning, offset }, often),
    door.animate({ scale: ["1", "0.975", "1", "0.975", "1", "1"], offset }, often),
  ];
  return () => {
    for (const one of both) one.cancel();
  };
}

/** The door swings open towards the reader. */
function swing({ door, glow }: Pieces): void {
  const eye = `perspective(${String(door.offsetWidth * EYE)}px)`;
  const way = { duration: SWING_MS, easing: "ease-in-out", fill: "forwards" } as const;
  door.animate({ transform: [`${eye} rotateY(0deg)`, `${eye} rotateY(${String(OPEN)}deg)`] }, way);
  glow.animate({ opacity: [1, 0] }, way);
}

/** The hedgehog leaps in onto its rug, and the hole of the door gets larger until the whole page lies in it. */
function goThrough(layer: HTMLElement, { front, door, figure }: Pieces): Animation {
  const way = { duration: GO_MS, easing: THROUGH, fill: "forwards" } as const;
  const half = door.offsetWidth / 2;
  const [x, y] = [door.offsetLeft + half, door.offsetTop + half];
  const farthest = Math.hypot(x, Math.max(y, layer.offsetHeight - y));
  const rug = onRug(layer)?.getBoundingClientRect();
  if (rug) {
    const steps = wayUp(figure.getBoundingClientRect(), rug, window.innerWidth);
    leap(figure, { steps, delay: 0, duration: GO_MS });
  }
  roomOf(layer)
    ?.querySelector(".room-camera")
    ?.animate(
      {
        // Smaller round the middle of the door: by itself the camera gets smaller round its corner.
        translate: [`${String(x * (1 - FAR))}px ${String(y * (1 - FAR))}px`, "0px 0px"],
        scale: [String(FAR), "1"],
      },
      way,
    );
  front.animate({ scale: ["1", String((farthest / half) * 1.05)] }, way);
  return front.animate({ opacity: [1, 1, 0], offset: [0, 0.6, 1] }, way);
}
