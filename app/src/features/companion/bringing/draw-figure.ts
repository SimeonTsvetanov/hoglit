// Puts the hedgehog into a pose.
import { type Parts, show } from "./find-parts.ts";
import { arc, mix, moveTo, type Point, write } from "./measures.ts";
import { MIDDLE, SCALE, SEAT, type Stage } from "./stage.ts";

/** The parts of the hedgehog that move. */
export const FIGURE_PARTS = [
  "body",
  "armA",
  "armB",
  "head",
  "face",
  "eyes",
  "strain",
  "glad",
  "smile",
  "teeth",
  "laugh",
  "paws",
  "pawA",
  "pawB",
] as const;

/** How it sits. Angles are in degrees, the paws in the units of its drawing. */
export interface Pose {
  readonly lean: number;
  /** Above 1 it stretches, below it is pressed together. */
  readonly stretch: number;
  readonly pawA: Point;
  readonly pawB: Point;
  readonly mood: "calm" | "strain" | "glad" | "surprised";
  /** How far the face is turned aside: it looks there. */
  readonly look: Point;
  readonly nod: number;
}

/** The paws when it holds the book up. */
export const HANDS_UP: Pick<Pose, "pawA" | "pawB"> = { pawA: [96, 30], pawB: [304, 30] };

/** Returns where a point of its drawing is in the scene. */
export function placeOnFigure(
  { x, y }: Pick<Stage, "x" | "y">,
  { lean, stretch }: Pick<Pose, "lean" | "stretch">,
  point: Point,
): Point {
  const angle = (lean * Math.PI) / 180;
  const across = (point[0] - MIDDLE) * SCALE;
  const up = (point[1] - SEAT) * SCALE * stretch;
  return [
    x + across * Math.cos(angle) - up * Math.sin(angle),
    y + across * Math.sin(angle) + up * Math.cos(angle),
  ];
}

/** It blinks every few seconds, never evenly: two waves that do not fit together say when. */
function openness(time: number): number {
  const beat = (time + Math.sin(time * 0.37) * 1.3) % 3.4;
  return 1 - arc(beat / 0.16) * 0.92;
}

/** Draws an arm from the shoulder to the paw. */
function armTo(shoulder: number, [x, y]: Point, isUp: boolean): string {
  const elbow = isUp
    ? `${write(mix(shoulder, x, 0.9))} 200`
    : `${write(mix(shoulder, x, 0.4))} 330`;
  return `M${String(shoulder)} ${isUp ? "300" : "302"}Q${elbow} ${write(x)} ${write(y)}`;
}

/** Draws the pose at a time, in seconds since the scene has begun. */
export function drawFigure(
  parts: Parts<(typeof FIGURE_PARTS)[number]>,
  stage: Pick<Stage, "x" | "y">,
  pose: Pose,
  time: number,
): void {
  const { lean, stretch, pawA, pawB, mood, look, nod } = pose;
  const isUp = pawA[1] < MIDDLE;
  const place = [
    moveTo(stage.x, stage.y),
    `rotate(${write(lean)})`,
    `scale(${String(SCALE)} ${(SCALE * stretch).toFixed(3)})`,
    `translate(${String(-MIDDLE)} ${String(-SEAT)})`,
  ].join(" ");
  parts.body.setAttribute("transform", place);
  parts.paws.setAttribute("transform", place);
  parts.armA.setAttribute("d", armTo(146, pawA, isUp));
  parts.armB.setAttribute("d", armTo(236, pawB, isUp));
  parts.pawA.setAttribute("transform", `${moveTo(...pawA)} rotate(${isUp ? "20" : "-24"})`);
  parts.pawB.setAttribute("transform", `${moveTo(...pawB)} rotate(${isUp ? "-20" : "-12"})`);
  parts.head.setAttribute("transform", `rotate(${write(nod)} 200 280)`);
  parts.face.setAttribute("transform", moveTo(...look));
  drawFace(parts, mood, time);
}

function drawFace(
  parts: Parts<(typeof FIGURE_PARTS)[number]>,
  mood: Pose["mood"],
  time: number,
): void {
  const isOpen = mood === "calm" || mood === "surprised";
  const height = mood === "surprised" ? 1.12 : openness(time);
  // The eyes close towards their middle, at 212 on the drawing.
  const closed = `translate(0 ${write(212 * (1 - height))}) scale(1 ${height.toFixed(3)})`;
  parts.eyes.setAttribute("transform", closed);
  show(parts.eyes, isOpen);
  show(parts.strain, mood === "strain");
  show(parts.teeth, mood === "strain");
  show(parts.glad, mood === "glad");
  show(parts.smile, mood === "calm");
  show(parts.laugh, mood === "glad" || mood === "surprised");
}
