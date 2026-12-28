// Plays how the hedgehog greets whoever has just opened the app. The app begins with it, rolled up (start-scene.ts of shell.motion): it
// comes out of its ball, is glad, rolls itself up again and bounces into its boat, as after a book (../opening/play-closing.ts), and only
// then the shelf is seen. Who comes back after a while has the shelf before them: there it leaps out of its boat first.
import type { StartScene } from "../../../shell/motion/index.ts";
import { hop, HOP_MS, putFigure } from "../feasts/feast-pieces.ts";
import { centreOf, middleOf } from "../feasts/figure-place.ts";
import type { Box } from "../opening/ball.ts";
import { landAtHome, setAway } from "../opening/at-home.ts";
import { createCues } from "../opening/cues.ts";
import { leap } from "../opening/leap.ts";
import { poser } from "../opening/poses.ts";
import { CURL_MS, goHome, HOME_MS, layBall, rollUp, unroll } from "../opening/roll.ts";
import { wayUp } from "../opening/way-up.ts";

const LEAP_MS = 460;
const HOPS = 2;
/** So long it looks at the reader before it hops, and after it. */
const LOOK_MS = 120;

/** How high it hops, by its own height. */
const HIGH = 0.12;

/** What it needs to know. */
interface Stage {
  readonly figure: HTMLElement;
  /** The hedgehog in its boat. */
  readonly home: HTMLElement;
  /** With what the app has begun, when it still covers the shelf. */
  readonly start: StartScene | undefined;
}

/**
 * Plays it in this element.
 *
 * @returns The function that ends it at once, wherever it is: the hedgehog then sits in its boat.
 */
export function playGreeting(layer: HTMLElement, stage: Stage, onEnd: () => void): () => void {
  const { figure, home, start } = stage;
  const cues = createCues();
  const window = { width: innerWidth, height: innerHeight };
  const box = start ? centreOf(window) : middleOf(window);
  const place = home.getBoundingClientRect();

  putFigure(figure, box);
  setAway(home, true);
  const isThere = start ? comeOut(start, figure) : leapOut(figure, box, place);
  const isGlad = isThere + LOOK_MS;
  const rolls = isGlad + HOPS * HOP_MS + LOOK_MS;
  const stand = poser(figure);
  stand("comes");
  cues.after(isThere, () => {
    stand("cheers");
  });
  hop([figure], { delay: isGlad, times: HOPS, high: box.height * HIGH });
  const ball = layBall(layer, { figure: box });
  if (ball) {
    rollUp(ball, figure, rolls);
    goHome(ball, place, rolls);
  }
  cues.after(rolls, () => {
    start?.leave();
  });
  cues.after(rolls + HOME_MS, () => {
    landAtHome(home);
    onEnd();
  });
  return () => {
    cues.end();
    start?.leave();
    setAway(home, false);
  };
}

/**
 * Lets it come out of the ball with which the app has begun. Returns when it stands there, in milliseconds.
 *
 * `unroll` ends the rocking of the ball where it is, and shows the hedgehog in ways that `rollUp` does not use, which waits for its
 * moment from now on: the browser moves a box by itself only while one thing moves it in one way (docs/DECISIONS.md, 2026-12-28).
 */
function comeOut({ ball }: StartScene, figure: HTMLElement): number {
  unroll(ball, figure);
  return 2 * CURL_MS;
}

/** Lets it leap out of its boat. Returns when it stands there, in milliseconds. */
function leapOut(figure: HTMLElement, box: Box, home: Box): number {
  const steps = wayUp(box, home, innerWidth).toReversed();
  leap(figure, { steps, delay: 0, duration: LEAP_MS });
  return LEAP_MS;
}
