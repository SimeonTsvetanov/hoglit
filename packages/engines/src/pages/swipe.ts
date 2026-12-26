// A finger that pushes a page aside, and whether it turns it. Only calculates; follow-finger.ts and `engine.fixed` listen.

/** A shorter way is a tap, in CSS pixels. The copied engine gives a finger as much. */
export const STILL_A_TAP = 10;
/** So much of a page turns it, however slow the finger is. */
const FAR = 0.25;
/** So many pixels in a millisecond turn it, however short the way was. */
const FAST = 0.35;
/** A finger that has rested so long before it left was not fast any more. */
const RESTED_MS = 80;

/** One finger on its way across the page. */
export interface Swipe {
  /** How far it has come, in CSS pixels: negative to the left. */
  readonly x: () => number;
  readonly follow: (x: number, at: number) => void;
  /** Says whether a finger that has just left turns a page of this width: it went far enough, or it threw it. */
  readonly turns: (leftAt: number, width: number) => boolean;
}

/** Begins with the first touch. */
export function beginSwipe(beganAt: number): Swipe {
  let way = 0;
  let speed = 0; // in pixels a millisecond, over the last piece of the way
  let seenAt = beganAt;
  return {
    x: () => way,
    follow: (x, at) => {
      speed = (x - way) / Math.max(1, at - seenAt);
      way = x;
      seenAt = at;
    },
    turns: (leftAt, width) => {
      const isFast = Math.abs(speed) > FAST && leftAt - seenAt <= RESTED_MS;
      return isFast ? Math.sign(speed) === Math.sign(way) : Math.abs(way) >= FAR * width;
    },
  };
}
