// The way through a round glass, calculated: the world with the glass grows until the glass holds the window, and what is seen in it
// grows with it, so that both stay on each other in every moment.

/** A glass in a window. All lengths are CSS pixels, from the upper left corner of the window. */
export interface GlassInWindow {
  readonly window: { readonly width: number; readonly height: number };
  /** The middle of the glass. */
  readonly eye: { readonly x: number; readonly y: number };
  readonly radius: number;
}

/** Where a movement begins and ends, for `transform`. Both go with one easing. */
type FromTo = readonly [from: string, to: string];

/** The movements of both. */
interface WayThrough {
  /** That of the world, whose origin is the middle of the glass. */
  readonly world: FromTo;
  /** That of what is seen, which has the size of the window and its origin in the middle. */
  readonly seen: FromTo;
}

const write = (x: number, y: number, scale: number): string =>
  `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${scale.toFixed(5)})`;

/**
 * Returns them. A browser goes from one number to the other in a straight line: the world from 1 to so many times, what is seen from
 * one part of that to 1. So at every moment the one is the other times the same number.
 */
export function movementsOf({ window, eye, radius }: GlassInWindow): WayThrough {
  const larger = Math.hypot(window.width, window.height) / 2 / radius;
  const [x, y] = [window.width / 2 - eye.x, window.height / 2 - eye.y];
  return {
    world: [write(0, 0, 1), write(x, y, larger)],
    seen: [write(-x, -y, 1 / larger), write(0, 0, 1)],
  };
}
