// Plays how the hedgehog goes into its room: it leaps out of its boat onto the deck, where the round door opens for it, and goes in at
// once; the reader goes with it, through the door. The cabin is seen behind the door while it opens: the room itself, seen from afar, or as
// long as it is not there a small picture of it. The browser itself moves everything, as in ../opening/play-opening.ts: the room is
// unpacked at that very moment.
import { findAtHome, landAtHome, setAway } from "../opening/at-home.ts";
import { type Cues, createCues } from "../opening/cues.ts";
import { leap } from "../opening/leap.ts";
import { poser } from "../opening/poses.ts";
import { wayUp } from "../opening/way-up.ts";

/** In milliseconds from the tap. */
const COVERED = 170;
const COMES = 40;
const LANDS = 430;
const OPENS = 120;

const SWING_MS = 340;
const FADE_MS = 160;
/** So long the browser has to draw the room, before it is seen and before anything goes there. */
const DRAWS_MS = 180;
/** So long after it the room is not drawn anew: the hedgehog still lands on its rug. */
const STEADY_MS = 900;
const GO_MS = 560;
const BREATH_MS = 1500;

const THROUGH = "cubic-bezier(0.55, 0, 0.35, 1)";
/** So far the door opens, in degrees, and so near to it the eye is, by its own width. */
const OPEN = -112;
const EYE = 4;
/** How small the room is while it is seen through the door. */
const FAR = 0.55;

/** The scene while it is played. */
export interface Entering {
  /** The room is there: the hedgehog goes in as soon as it stands at the door. A second call does nothing. */
  readonly open: () => void;
  /** Ends it at once, wherever it is, and leaves everything as it was. */
  readonly end: () => void;
}

/** The pieces that move, each as a whole. */
type Pieces = Readonly<Record<"picture" | "front" | "door" | "figure", HTMLElement>>;

function findPieces(layer: HTMLElement): Pieces {
  const find = (name: string): HTMLElement => {
    const piece = layer.querySelector<HTMLElement>(`.entering-${name}`);
    if (piece === null) throw new Error(`deck.tsx draws no .entering-${name}: add it there.`);
    return piece;
  };
  return {
    picture: find("picture"),
    front: find("front"),
    door: find("door"),
    figure: find("figure"),
  };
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
  let room: "missing" | "there" | "drawn" = "missing";
  let waiting: Animation | undefined;
  let seenFar: Animation | undefined;
  let rug: DOMRect | undefined;

  const end = (): void => {
    state = "over";
    seenFar?.cancel(); // whoever taps past it finds the room in its place
    cues.end();
    setAway(home, false);
  };
  const arrive = (): void => {
    if (state === "over") return;
    end();
    onIn();
  };
  const go = (): void => {
    if (state !== "waiting" || room !== "drawn") return;
    state = "going";
    waiting?.cancel();
    goThrough(layer, pieces, rug).addEventListener("finish", () => {
      const sitting = onRug(layer); // the scene is gone with the next line
      arrive();
      landAtHome(sitting);
    });
  };

  stand("comes");
  come(pieces, home);
  hide(layer, home, cues);
  cues.after(LANDS, () => {
    state = "waiting";
    stand("cheers");
    waiting = breathe(pieces);
    go();
  });
  const passBy = (): void => {
    if (room !== "missing") arrive();
  };
  layer.addEventListener("click", passBy, { signal: cues.signal });
  return {
    open: () => {
      if (room !== "missing") return;
      room = "there";
      rug = onRug(layer)?.getBoundingClientRect(); // before the room moves away
      seenFar = showRoom(layer, pieces, state === "coming" ? COVERED : 0);
      cues.after(DRAWS_MS, () => {
        room = "drawn";
        go();
      });
    },
    end,
  };
}

/** The deck comes over the shelf, its door opens, and the hedgehog leaps up onto it. */
function come({ front, picture, door, figure }: Pieces, home: Element | null): void {
  for (const piece of [front, picture]) {
    piece.animate({ opacity: [0, 1] }, { duration: COVERED, fill: "both" });
  }
  swing(door);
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

/** Its place in the boat is empty, and the room may be seen once the deck hides the shelf. */
function hide(layer: HTMLElement, home: SVGSVGElement | null, cues: Cues): void {
  setAway(home, true);
  cues.after(COVERED, () => {
    layer.dataset["covered"] = "";
  });
}

/** It stands at the open door and breathes, until the room is there. */
function breathe({ figure }: Pieces): Animation {
  return figure.animate(
    { scale: ["1 1", "1.015 0.975", "1 1"] },
    { duration: BREATH_MS, iterations: Infinity, easing: "ease-in-out" },
  );
}

/** The door swings open towards the reader. */
function swing(door: HTMLElement): void {
  const eye = `perspective(${String(door.offsetWidth * EYE)}px)`;
  door.animate(
    { transform: [`${eye} rotateY(0deg)`, `${eye} rotateY(${String(OPEN)}deg)`] },
    { delay: OPENS, duration: SWING_MS, easing: "ease-in-out", fill: "both" },
  );
}

/** Where the room is while it is seen through the door: smaller round the middle of the door, as by itself it gets smaller round its corner. */
function farPose({ door }: Pieces): { readonly translate: string; readonly scale: string } {
  const half = door.offsetWidth / 2;
  const [x, y] = [door.offsetLeft + half, door.offsetTop + half];
  return {
    translate: `${String(x * (1 - FAR))}px ${String(y * (1 - FAR))}px`,
    scale: String(FAR),
  };
}

const cameraOf = (layer: Element): HTMLElement | null =>
  roomOf(layer)?.querySelector<HTMLElement>(".room-camera") ?? null;

/** Lets the browser draw the room once, in its full size, and only move that drawing until the hedgehog has landed. */
function keepDrawing(camera: HTMLElement): void {
  camera.style.willChange = "transform";
  setTimeout(
    () => {
      camera.style.removeProperty("will-change");
    },
    DRAWS_MS + LANDS + GO_MS + STEADY_MS,
  );
}

/** The room itself takes the place of its picture behind the door, as soon as the deck hides the shelf. */
function showRoom(layer: HTMLElement, pieces: Pieces, delay: number): Animation | undefined {
  const far = farPose(pieces);
  pieces.picture.animate(
    { opacity: [1, 0] },
    { delay: delay + DRAWS_MS, duration: FADE_MS, fill: "forwards" },
  );
  const camera = cameraOf(layer);
  if (camera !== null) keepDrawing(camera);
  return camera?.animate([far, far], { duration: 1, fill: "forwards" });
}

/** The hedgehog leaps in onto its rug, and the hole of the door gets larger until the whole page lies in it. */
function goThrough(layer: HTMLElement, pieces: Pieces, rug: DOMRect | undefined): Animation {
  const { front, door, figure } = pieces;
  const way = { duration: GO_MS, easing: THROUGH, fill: "forwards" } as const;
  const half = door.offsetWidth / 2;
  const [x, y] = [door.offsetLeft + half, door.offsetTop + half];
  const farthest = Math.hypot(x, Math.max(y, layer.offsetHeight - y));
  if (rug) {
    const steps = wayUp(figure.getBoundingClientRect(), rug, window.innerWidth);
    leap(figure, { steps, delay: 0, duration: GO_MS });
  }
  cameraOf(layer)?.animate([farPose(pieces), { translate: "0px 0px", scale: "1" }], way);
  front.animate({ scale: ["1", String((farthest / half) * 1.05)] }, way);
  return front.animate({ opacity: [1, 1, 0], offset: [0, 0.6, 1] }, way);
}
