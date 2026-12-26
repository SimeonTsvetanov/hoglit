// The drops of a splash. There is room for so many at a time, and a new one takes the place of one that has fallen back.
import { show } from "./find-parts.ts";
import { write } from "./measures.ts";

/** How many drops are drawn at the most. */
export const DROP_COUNT = 28;

/** How fast they fall, in units of the scene and seconds. */
const GRAVITY = 640;

interface Drop {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  /** Where the water is. */
  readonly floor: number;
}

/** The drops in the air. */
export interface Drops {
  /** Throws some up from a place. */
  readonly splash: (x: number, y: number, count: number, force: number) => void;
  /** Moves them, and draws each with one of the circles. */
  readonly move: (seconds: number, circles: readonly SVGElement[]) => void;
}

/**
 * Makes the drops of the scene, none of which flies yet.
 *
 * @param random - From 0 to 1, as `Math.random`.
 */
export function createDrops(random: () => number): Drops {
  let flying: Drop[] = [];
  return {
    splash: (x, y, count, force) => {
      const born = Array.from({ length: count }, (): Drop => {
        const speedX = (random() - 0.5) * 230 * force;
        return { x, y, speedX, speedY: -(110 + random() * 210) * force, floor: y + 6 };
      });
      flying = [...flying, ...born].slice(-DROP_COUNT);
    },
    move: (seconds, circles) => {
      for (const drop of flying) {
        drop.speedY += GRAVITY * seconds;
        drop.x += drop.speedX * seconds;
        drop.y += drop.speedY * seconds;
      }
      flying = flying.filter(({ y, floor, speedY }) => y < floor || speedY < 0);
      for (const [at, circle] of circles.entries()) {
        const drop = flying[at];
        show(circle, drop !== undefined);
        if (drop === undefined) continue;
        circle.setAttribute("cx", write(drop.x));
        circle.setAttribute("cy", write(drop.y));
      }
    },
  };
}
