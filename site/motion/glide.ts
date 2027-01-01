// The way from one stop to the next: it sets off at once, and comes to rest softly.

/** How long one picture takes to become the next, in milliseconds. */
const DURATION = 950;

/** Returns how much of the way is done, 0 to 1, when `time` of the time is over, 0 to 1. */
export function easeGlide(time: number): number {
  return 1 - (1 - Math.min(1, Math.max(0, time)) ** 1.35) ** 3;
}

/** A scroll that is on its way. */
export interface Glide {
  /** Ends it where it is. */
  readonly stop: () => void;
}

/** Scrolls the page to a place, and calls `onEnd` when it is there. */
export function glideTo(target: number, onEnd: () => void): Glide {
  const from = window.scrollY;
  let frame = 0;
  let start: number | undefined;
  const draw = (now: number): void => {
    start ??= now;
    const done = (now - start) / DURATION;
    // `instant`, because the styles make every other scroll of the page a slow one.
    window.scrollTo({ top: from + (target - from) * easeGlide(done), behavior: "instant" });
    if (done < 1) frame = requestAnimationFrame(draw);
    else onEnd();
  };
  frame = requestAnimationFrame(draw);
  return {
    stop: () => {
      cancelAnimationFrame(frame);
    },
  };
}
