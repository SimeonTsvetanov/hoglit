// Plays how the hedgehog goes into its room: it leaps out of its boat onto the deck, where the round door opens for it, and goes in; the
// reader goes with it, through the door. The cabin is seen behind the door: first a small picture of it, then the room itself, from afar.
//
// It is played in two parts, and in each of them the browser only moves pictures that are drawn already. A phone that has to draw
// while something moves shows fewer pictures in a second, and that is seen as a stutter (docs/DECISIONS.md, 2026-12-28):
//   1. the deck comes, the hedgehog leaps up to its door, the door swings open and the hedgehog looks in, so that the reader can look in
//      too; the room is put together meanwhile, unseen and undrawn;
//   2. when all of that has ended and the room is there, the room is shown under the deck and the way through the door begins, both in
//      the same task: the browser then draws the room first and starts every movement together, in the first frame that has it.
// Nothing in here waits for a clock: each part begins when the one before has ended.
import { findAtHome, landAtHome, setAway } from "../opening/at-home.ts";
import { leap } from "../opening/leap.ts";
import { poser } from "../opening/poses.ts";
import { wayUp } from "../opening/way-up.ts";

/** In milliseconds from the first frame of the deck. */
const COVERED = 170;
const COMES = 40;
const LANDS = 430;
const OPENS = 260;

// The door takes its time: this is the one moment in which the reader sees what lies behind it.
const SWING_MS = 700;
const LOOK_MS = 520;
const FADE_MS = 160;
const GO_MS = 860;
const BREATH_MS = 1500;
/** Later than any scene lasts: what begins then never begins. */
const NEVER_MS = 3_600_000;

const THROUGH = "cubic-bezier(0.55, 0, 0.35, 1)";
/** So far the door opens, in degrees, and so near to it the eye is, by its own width. */
const OPEN = -112;
const EYE = 4;
/** How small the room is while it is seen through the door. */
const FAR = 0.55;

/** The scene while it is played. */
export interface Entering {
  /** The room is there: the hedgehog goes in as soon as it has looked through the open door. A second call does nothing. */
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
const onRug = (layer: Element): HTMLElement | null =>
  roomOf(layer)?.querySelector<HTMLElement>(".room-hedgehog") ?? null;

/** Finds the box around the picture of the room: it fills the page. */
const aroundRoom = (layer: Element): HTMLElement | null =>
  roomOf(layer)?.querySelector<HTMLElement>(".room-camera")?.parentElement ?? null;

/** Calls back when all of these have ended by themselves; never when one of them was taken away before. */
function whenOver(movements: readonly Animation[], act: () => void): void {
  Promise.all(movements.map((movement) => movement.finished)).then(act, () => undefined);
}

/**
 * Plays it in this element. A tap goes past it once the room is there.
 *
 * @param onIn - Called once, when the hedgehog sits on its rug and nothing may lie over the room any more.
 */
export function playEntering(layer: HTMLElement, onIn: () => void): Entering {
  const pieces = findPieces(layer);
  const stand = poser(pieces.figure);
  const home = findAtHome();
  const over = new AbortController();
  let state: "coming" | "looking" | "waiting" | "going" | "over" = "coming";
  let isRoomThere = false;
  let atDoor: Animation | undefined;
  let nearer: Animation | undefined;

  const end = (): void => {
    state = "over";
    nearer?.cancel(); // whoever taps past it finds the room in its place
    atDoor?.cancel();
    letGo(pieces); // for a way that is not gone after all
    over.abort();
    setAway(home, false);
  };
  const arrive = (): void => {
    if (state === "over") return;
    end();
    onIn();
  };
  const go = (): void => {
    if (state !== "waiting" || !isRoomThere) return;
    state = "going";
    atDoor?.cancel();
    const through = goThrough(layer, pieces);
    nearer = through.nearer;
    whenOver(through.all, () => {
      const sitting = onRug(layer); // the scene is gone with the next line
      arrive();
      landAtHome(sitting);
    });
  };

  stand("comes");
  setAway(home, true);
  whenOver(come(layer, pieces, home), () => {
    if (state !== "coming") return;
    state = "looking";
    stand("cheers");
    atDoor = lookIn(pieces);
    whenOver([atDoor], () => {
      if (state !== "looking") return;
      state = "waiting";
      atDoor = breathe(pieces);
      go();
    });
  });
  const passBy = (): void => {
    if (isRoomThere) arrive();
  };
  layer.addEventListener("click", passBy, { signal: over.signal });
  return {
    open: () => {
      isRoomThere = true;
      go();
    },
    end,
  };
}

/** The deck comes over the shelf, its door opens, and the hedgehog leaps up onto it. Returns what has to end before anything else begins. */
function come(layer: HTMLElement, pieces: Pieces, home: Element | null): readonly Animation[] {
  const { front, picture, door, figure } = pieces;
  const appears = { duration: COVERED, fill: "backwards" } as const;
  // The deck is drawn once, as sharp as it has to be when it is at its largest: the browser draws a picture for the largest size of
  // a movement that it knows of. Without this it would draw the whole deck a second time in the moment in which the way begins.
  front.animate(
    { scale: ["1", String(reachOf(layer, door))] },
    { delay: NEVER_MS, duration: GO_MS },
  );
  return [
    front.animate({ opacity: [0, 1] }, appears),
    picture.animate({ opacity: [0, 1] }, appears),
    swing(door),
    leap(figure, {
      steps: wayUp(
        figure.getBoundingClientRect(),
        home?.getBoundingClientRect(),
        window.innerWidth,
      ).toReversed(),
      delay: COMES,
      duration: LANDS - COMES,
      fill: "backwards",
    }),
  ];
}

/** It leans to the open door, looks in and stands straight again. */
function lookIn({ figure }: Pieces): Animation {
  const leaning = "translateX(-7%) rotate(-7deg)";
  return figure.animate(
    { transform: ["none", leaning, leaning, "none"], offset: [0, 0.35, 0.65, 1] },
    { duration: LOOK_MS, easing: "ease-in-out" },
  );
}

/** It stands at the open door and breathes, until the room is there. */
function breathe({ figure }: Pieces): Animation {
  return figure.animate(
    { transform: ["none", "scale(1.015, 0.975)", "none"] },
    { duration: BREATH_MS, iterations: Infinity, easing: "ease-in-out" },
  );
}

/** The door swings open towards the reader, and stays open. */
function swing(door: HTMLElement): Animation {
  const eye = `perspective(${String(door.offsetWidth * EYE)}px)`;
  return door.animate(
    { transform: [`${eye} rotateY(0deg)`, `${eye} rotateY(${String(OPEN)}deg)`] },
    { delay: OPENS, duration: SWING_MS, easing: "ease-in-out", fill: "both" },
  );
}

/** Ends what kept the deck sharp: a movement that has never begun (`come`). */
function letGo({ front }: Pieces): void {
  for (const held of front.getAnimations()) {
    if (held.playState !== "finished") held.cancel();
  }
}

/** The middle of the door on the page, and half of its width. */
function holeOf(door: HTMLElement): {
  readonly x: number;
  readonly y: number;
  readonly half: number;
} {
  const half = door.offsetWidth / 2;
  return { x: door.offsetLeft + half, y: door.offsetTop + half, half };
}

/** By how much the deck gets larger until the hole of its door holds the whole page. */
function reachOf(layer: HTMLElement, door: HTMLElement): number {
  const { x, y, half } = holeOf(door);
  const farthest = Math.hypot(x, Math.max(y, layer.offsetHeight - y));
  return (farthest / half) * 1.05;
}

/**
 * How the room comes nearer: from where it is seen through the door, smaller round the middle of the door, to its own place.
 *
 * What moves is the box around the room, which has no size of its own, and not the room, which has one (../room/ui/room.css). The
 * browser draws a picture as large as the largest size on its way. For the box that is exactly the size the room has afterwards, so
 * it keeps what it has drawn. For the room itself it takes another size, and draws the whole room a second time in the moment in
 * which the hedgehog lands (measured: docs/DECISIONS.md, 2026-12-28).
 */
function comeNearer(around: HTMLElement, door: HTMLElement): Animation {
  const { x, y } = holeOf(door);
  // The box gets smaller round its own middle.
  const left = (x - around.offsetWidth / 2) * (1 - FAR);
  const top = (y - around.offsetHeight / 2) * (1 - FAR);
  return around.animate(
    {
      transform: [
        `translate(${String(left)}px, ${String(top)}px) scale(${String(FAR)})`,
        "translate(0px, 0px) scale(1)",
      ],
    },
    { duration: GO_MS, easing: THROUGH, fill: "backwards" },
  );
}

/** The way through the door. */
interface Through {
  /** All of it. */
  readonly all: readonly Animation[];
  /** How the room comes nearer. Without it the room stands in its place. */
  readonly nearer: Animation | undefined;
}

/**
 * The room is seen in place of its picture, the hedgehog leaps in onto its rug, and the hole of the door gets larger until the whole
 * page lies in it. All of it begins in one task: the browser draws the room, and then starts every movement in the same frame.
 */
function goThrough(layer: HTMLElement, pieces: Pieces): Through {
  const { front, picture, door, figure } = pieces;
  const way = { duration: GO_MS, easing: THROUGH, fill: "forwards" } as const;
  // Where everything is, before anything is changed: afterwards the browser would have to lay out the page once more to say it.
  const rug = onRug(layer)?.getBoundingClientRect();
  const from = figure.getBoundingClientRect();
  const reach = reachOf(layer, door);
  const around = aroundRoom(layer);
  const nearer = around ? comeNearer(around, door) : undefined;
  letGo(pieces); // its real movement comes now
  layer.dataset["seen"] = "";
  const all = [
    picture.animate({ opacity: [1, 0] }, { duration: FADE_MS, fill: "forwards" }),
    front.animate({ scale: ["1", String(reach)] }, way),
    front.animate({ opacity: [1, 1, 0], offset: [0, 0.6, 1] }, way),
    ...(rug
      ? [leap(figure, { steps: wayUp(from, rug, window.innerWidth), delay: 0, duration: GO_MS })]
      : []),
    ...(nearer ? [nearer] : []),
  ];
  return { all, nearer };
}
