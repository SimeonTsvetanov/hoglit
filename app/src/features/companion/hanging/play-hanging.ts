// How the hedgehog hangs up a thing: it comes with it, puts it in its place, hits the nail three times, and goes back. The room can
// be used all the while: a touch ends it, and the thing is where the reader has put it.
import { burst } from "../feasts/sparks.tsx";
import { setAway } from "../opening/at-home.ts";
import { createCues, type Cues } from "../opening/cues.ts";
import { leap } from "../opening/leap.ts";
import { move } from "../opening/pieces.ts";
import { type ThrownStep, thrownTo } from "../opening/thrown.ts";
import type { Box } from "../room/places.ts";
import { type Stand, standBeside } from "./stand-beside.ts";
import { type InPlace, whenInPlace } from "./when-in-place.ts";

const COME_MS = 440;
const PUT_MS = 180;
const HIT_MS = 210;
/** So much of that time has passed when it hits. */
const HITS_AT = 0.55;
const HITS = 3;
/** It looks at its work. */
const LOOK_MS = 320;
/** The hammer is held so far back before it hits. */
const BACK = "rotate(-62deg)";

/** What is hung, and where it is played. */
export interface Hanging {
  readonly layer: HTMLElement;
  /** The page of the room. */
  readonly room: Element;
  readonly code: string;
  readonly place: string;
  /** Whether the thing hangs on a nail there. */
  readonly hangs: boolean;
  /** Called once it is over, also when a touch has ended it. */
  readonly onEnd: () => void;
}

/** Plays it as soon as the thing is in its place and the room stands still. Returns what ends it. */
export function playHanging({ layer, room, code, place, hangs, onEnd }: Hanging): () => void {
  const cues = createCues();
  const rug = room.querySelector<SVGSVGElement>(".room-hedgehog");
  const found = whenInPlace({ room, code, place, signal: cues.signal }, (there) => {
    if (there === undefined) onEnd();
    else cues.after(playAt({ layer, rug, cues, hangs, there }), onEnd);
  });
  for (const touch of ["pointerdown", "keydown", "wheel"]) {
    window.addEventListener(touch, onEnd, { capture: true, signal: cues.signal });
  }
  return () => {
    cues.end();
    found.show();
    setAway(rug, false);
    delete layer.dataset["plays"];
    for (const moving of layer.getAnimations({ subtree: true })) moving.cancel();
  };
}

interface Play {
  readonly layer: HTMLElement;
  /** The hedgehog on its rug. */
  readonly rug: SVGSVGElement | null;
  readonly cues: Cues;
  readonly hangs: boolean;
  readonly there: InPlace;
}

/** Lets everything move, and returns when it is over. */
function playAt({ layer, rug, cues, hangs, there }: Play): number {
  const ground = layer.getBoundingClientRect();
  const from = boxOnRug(rug, ground);
  const thing = within(there.box, ground);
  const stand = standBeside({
    thing,
    hangs,
    roomWidth: ground.width,
    floor: from ? Math.max(from.y + from.height, thing.y + thing.height) : ground.height,
  });
  const { figure, carried, hammer, ladder } = findPieces(layer);
  setStage({ figure, carried, ladder }, stand, thing);
  hammer.style.visibility = hangs ? "" : "hidden";
  layer.toggleAttribute("data-plays", true);
  setAway(rug, from !== undefined);

  const way = wayFrom(from, stand.figure, ground.height);
  leap(figure, { steps: way.toReversed(), delay: 0, duration: COME_MS });
  if (stand.ladder) stretch(ladder, from !== undefined, ground.height - stand.ladder.y);
  putThing(carried, stand.figure, thing);
  hammer.style.transform = BACK;
  const inPlace = COME_MS + PUT_MS;
  cues.after(inPlace, () => {
    carried.style.visibility = "hidden";
    there.show();
    if (!hangs) settle(there.things);
  });
  const done = hangs ? hitNail({ cues, hammer, there, from: inPlace }) : inPlace;
  burst(layer, {
    x: thing.x + thing.width / 2,
    y: thing.y + thing.height * (hangs ? 0.08 : 0.4),
    far: stand.figure.width * 0.8,
    delay: done,
  });
  const leaves = done + LOOK_MS;
  cues.after(leaves, () => {
    leap(figure, { steps: way, delay: 0, duration: COME_MS });
    if (stand.ladder) stretch(ladder, from !== undefined, ground.height - stand.ladder.y, true);
  });
  return leaves + COME_MS;
}

/** The hedgehog on its rug, when the reader sees it: not while a wall faces them, nor beside the window. */
function boxOnRug(rug: SVGSVGElement | null, ground: DOMRect): Box | undefined {
  if (rug === null || rug.closest('[data-turned="true"]')) return undefined;
  const box = within(rug.getBoundingClientRect(), ground);
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const isInSight =
    middle.x > 0 && middle.x < ground.width && middle.y > 0 && middle.y < ground.height;
  return isInSight ? box : undefined;
}

const within = ({ x, y, width, height }: Box, ground: DOMRect): Box => ({
  x: x - ground.x,
  y: y - ground.y,
  width,
  height,
});

/** The way back from where it works: onto its rug, or down and out of the window. */
function wayFrom(rug: Box | undefined, figure: Box, roomHeight: number): readonly ThrownStep[] {
  if (rug === undefined) {
    return [
      { x: 0, y: 0, size: 1, part: 0 },
      { x: 0, y: roomHeight - figure.y + figure.height * 0.4, size: 1, part: 1 },
    ];
  }
  const x = rug.x + rug.width / 2 - figure.x - figure.width / 2;
  const y = rug.y + rug.height - figure.y - figure.height;
  return thrownTo({ x, y, size: rug.width / figure.width }, Math.max(0, y) + figure.height * 0.3);
}

interface Pieces {
  readonly figure: HTMLElement;
  readonly carried: HTMLElement;
  readonly hammer: HTMLElement;
  readonly ladder: HTMLElement;
}

function findPieces(layer: HTMLElement): Pieces {
  const find = (name: string): HTMLElement => {
    const piece = layer.querySelector<HTMLElement>(`.hanging-${name}`);
    if (piece === null) {
      throw new Error(`hanging-scene.tsx draws no .hanging-${name}: add it there.`);
    }
    return piece;
  };
  return {
    figure: find("figure"),
    carried: find("thing"),
    hammer: find("hammer"),
    ladder: find("ladder"),
  };
}

function setStage(
  { figure, carried, ladder }: Omit<Pieces, "hammer">,
  stand: Stand,
  thing: Box,
): void {
  figure.toggleAttribute("data-mirrored", stand.isMirrored);
  putAt(figure, stand.figure);
  putAt(carried, { x: 0, y: 0, width: thing.width, height: thing.height });
  carried.style.visibility = "";
  ladder.style.visibility = stand.ladder ? "" : "hidden";
  if (stand.ladder) putAt(ladder, stand.ladder);
}

function putAt(piece: HTMLElement, { x, y, width, height }: Box): void {
  Object.assign(piece.style, {
    left: `${x.toFixed(1)}px`,
    top: `${y.toFixed(1)}px`,
    width: `${width.toFixed(1)}px`,
    height: `${height.toFixed(1)}px`,
  });
}

/** The ladder grows out of the floor, or comes up with the hedgehog from below the window. */
function stretch(ladder: HTMLElement, isOnFloor: boolean, far: number, isBack = false): void {
  const away = isOnFloor ? "scaleY(0)" : move(0, far);
  ladder.animate(
    { transform: isBack ? ["none", away] : [away, "none"] },
    { duration: isOnFloor ? COME_MS * 0.7 : COME_MS, fill: "both", easing: "ease-out" },
  );
}

/** Over the head of the hedgehog as it comes, and then to its place. Seen from the corner of the hedgehog. */
function putThing(carried: HTMLElement, figure: Box, thing: Box): void {
  const held = move((figure.width - thing.width) / 2, figure.height * 0.08 - thing.height);
  carried.animate(
    { transform: [held, move(thing.x - figure.x, thing.y - figure.y)] },
    { delay: COME_MS, duration: PUT_MS, fill: "both", easing: "ease-in-out" },
  );
}

/** A thing that was put on a board gives a little. */
function settle(things: readonly SVGElement[]): void {
  for (const thing of things) {
    thing.style.transformOrigin = "50% 100%";
    thing.animate(
      { transform: ["scale(1.12, 0.82)", "scale(0.95, 1.08)", "none"] },
      { duration: 300, easing: "ease-out" },
    );
  }
}

interface Blows extends Pick<Play, "cues" | "there"> {
  readonly hammer: HTMLElement;
  /** When it begins. */
  readonly from: number;
}

/** Hits the nail. The thing trembles each time, and at last it swings until it hangs still. Returns when the last hit falls. */
function hitNail({ cues, hammer, there, from }: Blows): number {
  hammer.animate(
    [
      { transform: BACK, easing: "cubic-bezier(0.7, 0, 1, 0.6)" },
      { transform: "none", offset: HITS_AT },
      { transform: "none", offset: 0.7, easing: "ease-out" },
      { transform: BACK },
    ],
    { delay: from, duration: HIT_MS, iterations: HITS },
  );
  const hits = Array.from({ length: HITS }, (_, at) => from + HIT_MS * (at + HITS_AT));
  const last = hits.at(-1) ?? from;
  for (const hit of hits) {
    cues.after(hit, () => {
      for (const thing of there.things) {
        swing(thing, hit === last ? 9 : 3, hit === last ? 760 : 160);
      }
    });
  }
  return last;
}

/** On its nail, less and less. */
function swing(thing: SVGElement, wide: number, duration: number): void {
  thing.style.transformOrigin = "50% 0";
  thing.animate(
    { transform: [1, -0.7, 0.4, -0.2, 0].map((part) => `rotate(${String(wide * part)}deg)`) },
    { duration, easing: "ease-in-out" },
  );
}
