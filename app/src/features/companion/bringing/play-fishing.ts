// Moves what is drawn in fishing-scene.tsx.
import { drawBiter, drawSwimmers } from "./draw-deep.ts";
import { drawFigure, FIGURE_PARTS, HANDS_UP, placeOnFigure, type Pose } from "./draw-figure.ts";
import { bounceOf, drawLifted, END_PARTS } from "./draw-lifted.ts";
import { createDrops } from "./drops.ts";
import { childrenOf, findParts, type Parts, show } from "./find-parts.ts";
import { WAVE } from "./fishing-scene.tsx";
import {
  BITE,
  CAST,
  caughtAt,
  FISHING_START,
  type FishingRun,
  fishOn,
  isFighting,
  nibbleAt,
  swingAt,
} from "./fishing-run.ts";
import { arc, clamp, mix, moveTo, overshoot, type Point, smooth, write } from "./measures.ts";
import type { Moment, Play, PlayedMoment } from "./scene-props.ts";
import type { Stage } from "./stage.ts";

const NAMES = [
  ...FIGURE_PARTS,
  ...END_PARTS,
  "surface",
  "rim",
  "rings",
  "line",
  "float",
  "rodEdge",
  "rod",
  "surprise",
  "swimmers",
  "biter",
  "fin",
  "deepLine",
  "hook",
] as const;

type FishingParts = Parts<(typeof NAMES)[number]>;

/** What one picture is made from. */
interface Look {
  readonly run: FishingRun;
  /** Since when the book bites, and since when it is out; `undefined` before that. */
  readonly bite: number | undefined;
  readonly heldFor: number | undefined;
  /** The water goes up and down, from -1 to 1. */
  readonly sway: number;
  /** How the book pulls to and fro, from -1 to 1. */
  readonly tug: number;
  readonly nibble: number;
}

/** Plays the scene that is drawn in this element. */
export function playFishing(scene: SVGElement, stage: Stage): Play {
  const parts = findParts(scene, NAMES);
  const drops = createDrops(Math.random);
  let run = FISHING_START;
  /** Where the book was last seen in the water: it is lifted from there. */
  let lastSeen: Point = [floatAt(stage), stage.sea + 120];

  const draw = (isStill: boolean): PlayedMoment => {
    const look = lookAt(run, isStill);
    const { bite, heldFor } = look;
    const pose = poseOf(look, isStill);
    drawFigure(parts, stage, pose, isStill ? 1 : run.time);
    const tip = drawRod(parts, stage, look, pose);
    const hook = drawTackle(parts, stage, look, tip);
    drawSwimmers(childrenOf(parts.swimmers), stage, run.time);
    const place = drawBiter(parts, heldFor === undefined ? bite : undefined, hook, look.tug);
    lastSeen = place ?? lastSeen;
    drawLifted(parts, stage, heldFor, { at: lastSeen, size: 0.72, turn: 6 });
    drawWater(parts, stage, look, isStill);
    drawSurprise(parts.surprise, stage, bite);
    return { moment: momentOf(look), percent: heldFor === undefined ? 0 : 100, heldFor };
  };

  return {
    move: (seconds, arrival) => {
      const before = run;
      run = fishOn(run, seconds, arrival);
      const x = floatAt(stage);
      if (before.time < CAST.lands && run.time >= CAST.lands) drops.splash(x, stage.sea, 7, 0.6);
      if (isFighting(run) && Math.random() < seconds * 14) drops.splash(x, stage.sea, 2, 0.6);
      if (before.liftedAt === undefined && run.liftedAt !== undefined) {
        drops.splash(x, stage.sea, 20, 1.25);
      }
      drops.move(seconds, childrenOf(parts.drops));
      return draw(false);
    },
    settle: (arrival) => {
      run = caughtAt(arrival);
      return draw(true);
    },
  };
}

/** Where the float lies. */
const floatAt = ({ width, dock }: Stage): number => Math.max(74, dock - (width > 600 ? 210 : 96));

function lookAt(run: FishingRun, isStill: boolean): Look {
  const { time, bitAt, liftedAt } = run;
  return {
    run,
    bite: bitAt === undefined ? undefined : time - bitAt,
    heldFor: liftedAt === undefined ? undefined : time - liftedAt,
    sway: isStill ? 0 : Math.sin(time * 1.7),
    tug: isFighting(run) ? Math.sin(time * 24) : 0,
    nibble: isStill ? 0 : nibbleAt(run),
  };
}

function momentOf({ bite, heldFor }: Look): Moment {
  if (heldFor !== undefined) return "there";
  return bite !== undefined && bite > BITE.seen ? "nearly" : "waits";
}

function poseOf({ run, bite, heldFor, sway, tug, nibble }: Look, isStill: boolean): Pose {
  if (heldFor !== undefined && heldFor >= 0.3) {
    const lean = Math.sin(heldFor * 9) * 3 * Math.exp(-heldFor);
    const stretch = 1 + bounceOf(heldFor) * 0.05;
    return { ...HANDS_UP, lean, stretch, mood: "glad", look: [0, -8], nod: 0 };
  }
  const { time } = run;
  const swing = swingAt(time);
  const isTugged = isFighting(run);
  const isSurprised = bite !== undefined || nibble > 0.2;
  const calm = isSurprised ? "surprised" : "calm";
  return {
    lean: swing * 0.12 + (isTugged ? 9 + tug * 1.5 : sway * 0.7),
    stretch: 1 + (isStill ? 0 : Math.sin(time * 2.4) * 0.008),
    pawA: [84, 306 - Math.max(0, swing) * 0.4],
    pawB: [142, 322],
    mood: isTugged ? "strain" : calm,
    look: time < CAST.back + 0.2 ? [-6, -4] : [-16, 10],
    nod: sway * 1.2,
  };
}

/** The rod goes from the paws up to the left, and bends towards what pulls. Returns where its tip is. */
function drawRod(parts: FishingParts, stage: Stage, look: Look, pose: Pose): Point {
  const { run, heldFor, tug, nibble } = look;
  const isTugged = isFighting(run);
  const [x, y] = placeOnFigure(stage, pose, [106, 312]);
  const [endX, endY] = placeOnFigure(stage, pose, [176, 336]);
  const turned = -142 + swingAt(run.time) * 1.5 + pose.lean * 0.6 + (isTugged ? 12 : 0);
  const angle = (turned * Math.PI) / 180;
  const long = stage.width > 600 ? 210 : 148;
  const isWhipped = run.time > CAST.back && run.time < CAST.forward;
  const bend = isTugged ? 46 + tug * 5 : nibble * 12 + (isWhipped ? -22 : 4);
  const [dx, dy] = [Math.cos(angle) * long, Math.sin(angle) * long];
  const tip: Point = [x + dx, y + dy + bend];
  const line =
    `M${write(endX)} ${write(endY)}L${write(x)} ${write(y)}` +
    `Q${write(x + dx * 0.6)} ${write(y + dy * 0.6)} ${write(tip[0])} ${write(tip[1])}`;
  for (const rod of [parts.rodEdge, parts.rod]) {
    rod.setAttribute("d", line);
    show(rod, heldFor === undefined || heldFor < 0.3);
  }
  return tip;
}

/** How deep the float is drawn down. */
function diveOf({ bite, nibble, tug }: Look): number {
  if (bite === undefined) return nibble * 9;
  return bite < BITE.fights ? smooth((bite - BITE.seen) / 0.25) * 30 : 30 + tug * 5;
}

/** Draws the line, the float and the hook. Returns where the hook is. */
function drawTackle(parts: FishingParts, stage: Stage, look: Look, tip: Point): Point {
  const { run, heldFor, sway, tug, nibble } = look;
  const flight = clamp((run.time - CAST.flies) / (CAST.lands - CAST.flies));
  const isFlying = flight < 1;
  const water = stage.sea + sway * 2.5;
  const x = isFlying ? mix(tip[0], floatAt(stage), flight) : floatAt(stage) + tug * 6;
  const flown = mix(tip[1] + 26, water, flight * flight) - arc(flight) * 46;
  const y = isFlying ? flown : water + diveOf(look);
  const turn = isFlying ? flight * 300 : sway * 5 + tug * 10;
  parts.float.setAttribute("transform", `${moveTo(x, y)} rotate(${write(turn)})`);
  const hanging = isFlying ? 14 : 26 - nibble * 20;
  const slack = isFighting(run) ? 0 : hanging;
  const middle = `${write(mix(tip[0], x, 0.5))} ${write(mix(tip[1], y, 0.5) + slack)}`;
  parts.line.setAttribute(
    "d",
    `M${write(tip[0])} ${write(tip[1])}Q${middle} ${write(x)} ${write(y - 20)}`,
  );
  const sinks = smooth((run.time - CAST.lands) / 1.1);
  const hook: Point = [
    x + Math.sin(run.time * 1.1) * 7,
    mix(stage.sea + 12, 436, sinks) + diveOf(look) * 0.6,
  ];
  const bow = `${write(x)} ${write(mix(y, hook[1], 0.6))}`;
  parts.deepLine.setAttribute(
    "d",
    `M${write(x)} ${write(y + 8)}Q${bow} ${write(hook[0])} ${write(hook[1])}`,
  );
  parts.hook.setAttribute("transform", `${moveTo(...hook)} rotate(${write(sway * 6)})`);
  const isOut = heldFor !== undefined;
  for (const one of [parts.float, parts.line]) show(one, !isOut);
  for (const one of [parts.deepLine, parts.hook]) show(one, !isOut && !isFlying);
  return hook;
}

/** The waves go by, and rings run out from the float. */
function drawWater(parts: FishingParts, stage: Stage, look: Look, isStill: boolean): void {
  const { run, heldFor, sway } = look;
  const isShown = !isStill && heldFor === undefined && run.time > CAST.lands;
  show(parts.rings, isShown);
  if (isStill) return;
  const moved = moveTo((run.time * 16) % WAVE, sway * 2.5);
  parts.surface.setAttribute("transform", moved);
  parts.rim.setAttribute("transform", moved);
  parts.clouds.setAttribute("transform", moveTo(Math.sin(run.time * 0.05) * 26, 0));
  if (!isShown) return;
  parts.rings.setAttribute("transform", moveTo(floatAt(stage), stage.sea));
  for (const [at, ring] of childrenOf(parts.rings).entries()) {
    const age = ((run.time - CAST.lands) / 2.4 + at * 0.5) % 1;
    ring.setAttribute("rx", write(10 + age * 46));
    ring.setAttribute("ry", write(3 + age * 8));
    ring.setAttribute("opacity", ((1 - age) * 0.7).toFixed(2));
  }
}

function drawSurprise(sign: SVGElement, stage: Stage, bite: number | undefined): void {
  const since = (bite ?? 0) - BITE.seen;
  show(sign, since > 0 && since < 0.7);
  const size = Math.max(0, overshoot(since / 0.25));
  sign.setAttribute("transform", `${moveTo(stage.x - 6, stage.y - 186)} scale(${write(size)})`);
}
