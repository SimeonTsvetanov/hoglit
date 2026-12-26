// Moves what is drawn in rope-scene.tsx.
import { createDrops } from "./drops.ts";
import { drawFigure, FIGURE_PARTS, HANDS_UP, placeOnFigure, type Pose } from "./draw-figure.ts";
import { bounceOf, drawLifted, END_PARTS } from "./draw-lifted.ts";
import { childrenOf, findParts, type Parts, show } from "./find-parts.ts";
import { clamp, mix, moveTo, type Point, write } from "./measures.ts";
import {
  type Arrival,
  pulledTo,
  pullOn,
  reachOf,
  ROPE_START,
  type RopeRun,
  strengthOf,
  woundOf,
} from "./rope-run.ts";
import { COIL_GAP, FRONT_WAVE, LINE_LENGTHS, POST } from "./rope-scene.tsx";
import type { Moment, Play, PlayedMoment } from "./scene-props.ts";
import { SCALE, SEAT, type Stage } from "./stage.ts";

const NAMES = [
  ...FIGURE_PARTS,
  ...END_PARTS,
  "lines",
  "front",
  "raft",
  "wake",
  "rock",
  "cargo",
  "ropeEdge",
  "rope",
  "ropeTurns",
  "tail",
  "coils",
] as const;

type RopeParts = Parts<(typeof NAMES)[number]>;

/** Where the raft is, and how large at that distance. */
interface RaftPlace {
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

/** From here on, the book is nearly there. */
const NEARLY = 0.9;

/** Plays the scene that is drawn in this element. */
export function playRope(scene: SVGElement, stage: Stage): Play {
  const parts = findParts(scene, NAMES);
  const drops = createDrops(Math.random);
  let run = ROPE_START;

  const draw = (isStill: boolean): PlayedMoment => {
    const heldFor = run.liftedAt === undefined ? undefined : run.time - run.liftedAt;
    // The paws let go of the rope a moment after the book has left the raft.
    const isUp = heldFor !== undefined && heldFor >= 0.12;
    const raft = drawRaft(parts, stage, run, isStill);
    const pose = poseOf(run, stage, isUp ? heldFor : undefined, isStill);
    drawFigure(parts, stage, pose, isStill ? 1 : run.time);
    drawRope(parts, stage, { run, pose, raft, isUp });
    drawLifted(parts, stage, heldFor, { at: [raft.x, raft.y - 12], size: raft.size, turn: 0 });
    show(parts.cargo, heldFor === undefined);
    return {
      moment: heldFor === undefined ? goingOf(run) : "there",
      percent: run.percent,
      heldFor,
    };
  };

  return {
    move: (seconds: number, arrival: Arrival) => {
      const wasOnRaft = run.liftedAt === undefined;
      run = pullOn(run, seconds, arrival, stage.steps);
      if (wasOnRaft && run.liftedAt !== undefined) {
        const { x, y } = placeRaft(stage, run, 0);
        drops.splash(x, y, 9, 0.7);
      }
      drops.move(seconds, childrenOf(parts.drops));
      return draw(false);
    },
    settle: (arrival) => {
      run = pulledTo(arrival, stage.steps);
      return draw(true);
    },
  };
}

function goingOf(run: RopeRun): Moment {
  if (run.near >= NEARLY) return "nearly";
  return strengthOf(run) > 0.2 ? "pulls" : "waits";
}

/** The raft gets larger faster at first: what is far away moves less for the eye. */
function placeRaft(stage: Stage, { near }: RopeRun, sway: number): RaftPlace {
  const at = clamp(near, 0, 1.02);
  const height = at ** 0.85;
  const size = mix(0.42, 1, height);
  return {
    x: mix(stage.width * 0.1, stage.dock - 78, at),
    y: mix(stage.sea + 24, 424, height) + sway * 3 * size,
    size,
  };
}

function drawRaft(parts: RopeParts, stage: Stage, run: RopeRun, isStill: boolean): RaftPlace {
  const sway = isStill ? 0 : Math.sin(run.time * 1.9);
  const place = placeRaft(stage, run, sway);
  const { x, y, size } = place;
  parts.raft.setAttribute("transform", `${moveTo(x, y)} scale(${size.toFixed(3)})`);
  parts.rock.setAttribute("transform", `rotate(${write(sway * 2 - run.speed * 26)})`);
  parts.wake.setAttribute("rx", write(74 + Math.abs(run.speed) * 130));
  if (isStill) return place;
  for (const [at, line] of childrenOf(parts.lines).entries()) {
    const long = LINE_LENGTHS[at] ?? 1;
    line.setAttribute("transform", moveTo((run.time * (7 + at * 5)) % long, 0));
  }
  parts.front.setAttribute("transform", moveTo((run.time * 32) % FRONT_WAVE, 0));
  parts.clouds.setAttribute("transform", moveTo(Math.sin(run.time * 0.05) * 26, 0));
  return place;
}

/** @param heldFor - Since when it holds the book up; `undefined` while it pulls. */
function poseOf(
  run: RopeRun,
  { steps }: Stage,
  heldFor: number | undefined,
  isStill: boolean,
): Pose {
  const breath = isStill ? 0 : Math.sin(run.time * 2.4);
  if (heldFor !== undefined) {
    const lean = Math.sin(heldFor * 9) * 3 * Math.exp(-heldFor);
    const stretch = 1 + bounceOf(heldFor) * 0.05;
    return { ...HANDS_UP, lean, stretch, mood: "glad", look: [0, -8], nod: 0 };
  }
  const strength = strengthOf(run);
  // For one per cent it takes a small pull, for ten a large one with the eyes shut.
  const force = steps === 10 ? 1 : 0.55;
  const reach = reachOf(run);
  return {
    lean: strength * 13 * force + breath * 0.8,
    stretch: 1 + breath * 0.008 - strength * 0.03,
    pawA: [70 + reach * 62 * force, 312 - reach * 10],
    pawB: [150 + reach * 46 * force, 322 - reach * 6],
    mood: strength > 0.25 && steps === 10 ? "strain" : "calm",
    look: [-15, 6],
    nod: strength * -5 * force,
  };
}

interface RopeState {
  readonly run: RopeRun;
  readonly pose: Pose;
  readonly raft: RaftPlace;
  readonly isUp: boolean;
}

/** The rope hangs while nobody pulls, and is straight when the hedgehog leans back. */
function drawRope(parts: RopeParts, stage: Stage, { run, pose, raft, isUp }: RopeState): void {
  const strength = strengthOf(run);
  const [ax, ay] = placeOnFigure(stage, pose, pose.pawA);
  const [bx, by] = placeOnFigure(stage, pose, pose.pawB);
  const x = raft.x + 62 * raft.size;
  const y = raft.y - 8 * raft.size;
  const slack = (1 - strength) * Math.min(46, Math.hypot(ax - x, ay - y) * 0.24) + 3;
  const middle = `${write(mix(x, ax, 0.55))} ${write(mix(y, ay, 0.55) + slack)}`;
  const line = `M${write(x)} ${write(y)}Q${middle} ${write(ax)} ${write(ay)}L${write(bx)} ${write(by)}`;
  for (const rope of [parts.ropeEdge, parts.rope, parts.ropeTurns]) {
    rope.setAttribute("d", line);
    show(rope, !isUp);
  }
  const wound = woundOf(run);
  parts.ropeTurns.setAttribute("stroke-dashoffset", write(wound * -420));
  show(parts.tail, !isUp);
  drawCoils(parts, stage, wound, {
    from: placeOnFigure(stage, pose, [262, SEAT - 46]),
    slack: 1 - strength,
  });
}

/** Behind its back the rope goes round the post. */
function drawCoils(
  parts: RopeParts,
  stage: Stage,
  wound: number,
  tail: { readonly from: Point; readonly slack: number },
): void {
  const [x, y] = tail.from;
  const post = stage.x + POST;
  const top = stage.y - 10 - Math.min(9, Math.floor(wound * 10)) * COIL_GAP;
  const low = Math.max(y, top) + 16 * tail.slack * (SCALE * 2);
  parts.tail.setAttribute(
    "d",
    `M${write(x)} ${write(y)}Q${write(mix(x, post, 0.5))} ${write(low)} ${write(post - 18)} ${write(top + 3)}`,
  );
  for (const [at, coil] of childrenOf(parts.coils).entries()) {
    const part = clamp(wound * 10 - at);
    coil.setAttribute("stroke-dasharray", `${write(part * 100)} 200`);
    show(coil, part > 0.01);
  }
}
