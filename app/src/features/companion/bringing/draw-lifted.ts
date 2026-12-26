// Moves the book into the paws, and the stars out from behind it.
import { childrenOf, type Parts, show } from "./find-parts.ts";
import { arc, clamp, mix, moveTo, type Point, smooth, write } from "./measures.ts";
import type { Stage } from "./stage.ts";

/** The parts that both scenes have at their end. */
export const END_PARTS = ["clouds", "held", "drops", "stars"] as const;

/** How long the book flies, in seconds. */
const FLIGHT = 0.62;

/** From where the book comes. */
export interface Start {
  readonly at: Point;
  readonly size: number;
  readonly turn: number;
}

/** What differs between the scenes: how high the book flies, and how large it is in the paws. */
const FLIGHTS = {
  rope: { height: 90, size: 0.86 },
  fishing: { height: 40, size: 0.74 },
} as const;

/**
 * Draws the end: the book flies into the paws, which hold it up, and stars come out around it.
 *
 * @param since - How many seconds ago the book was lifted; `undefined` when it was not.
 */
export function drawLifted(
  parts: Parts<(typeof END_PARTS)[number]>,
  stage: Stage,
  since: number | undefined,
  start: Start,
): void {
  const { held, stars } = parts;
  show(held, since !== undefined);
  if (since === undefined) {
    for (const star of childrenOf(stars)) show(star, false);
    return;
  }
  const way = smooth(since / FLIGHT);
  const { height, size } = FLIGHTS[stage.kind];
  const top = stage.y - 160 - bounceOf(since) * 7;
  const x = mix(start.at[0], stage.x, way);
  const y = mix(start.at[1], top, way) - arc(since / FLIGHT) * height;
  const landing = 1 + arc((since - FLIGHT) / 0.3) * 0.09;
  held.setAttribute(
    "transform",
    `${moveTo(x, y)} rotate(${write(mix(start.turn, 360, way))}) ` +
      `scale(${(mix(start.size, size, way) * landing).toFixed(3)})`,
  );
  drawStars(childrenOf(stars), [stage.x, top - 50], since - FLIGHT);
}

/** The hedgehog hops for joy, each time less: from 1 to 0. */
export const bounceOf = (since: number): number =>
  Math.abs(Math.sin(since * 7)) * Math.exp(-since * 0.8);

function drawStars(stars: readonly SVGElement[], [x, y]: Point, since: number): void {
  for (const [at, star] of stars.entries()) {
    const life = clamp((since - (at % 3) * 0.07) / 0.9);
    show(star, life > 0 && life < 1);
    const angle = (at / stars.length) * Math.PI * 2 - 0.4;
    const far = 40 + 62 * (1 - (1 - life) ** 3);
    const place = moveTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far * 0.8);
    const size = arc(life) * (0.7 + (at % 3) * 0.25);
    star.setAttribute("transform", `${place} rotate(${write(life * 90)}) scale(${write(size)})`);
  }
}
