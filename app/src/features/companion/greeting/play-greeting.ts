// Plays how the hedgehog greets whoever has just opened the app: it leaps out of its boat into the middle of the window, is glad, rolls
// itself up and bounces home, as after a book (../opening/play-closing.ts). It takes no touch: the shelf can be used all the while.
import { hop, HOP_MS, putFigure } from "../feasts/feast-pieces.ts";
import { middleOf } from "../feasts/figure-place.ts";
import { landAtHome, setAway } from "../opening/at-home.ts";
import { createCues } from "../opening/cues.ts";
import { leap } from "../opening/leap.ts";
import { poser } from "../opening/poses.ts";
import { goHome, HOME_MS, layBall, rollUp } from "../opening/roll.ts";
import { wayUp } from "../opening/way-up.ts";

const LEAP_MS = 460;
const HOPS = 2;
/** So long it looks at the reader before it hops, and after it. */
const LOOK_MS = 120;

/** In milliseconds from the beginning. */
const GLAD = LEAP_MS + LOOK_MS;
const ROLLS = GLAD + HOPS * HOP_MS + LOOK_MS;

/** How high it hops, by its own height. */
const HIGH = 0.12;

/** What it needs to know. */
interface Stage {
  readonly figure: HTMLElement;
  /** The hedgehog in its boat. */
  readonly home: SVGSVGElement;
}

/**
 * Plays it in this element.
 *
 * @returns The function that ends it at once, wherever it is: the hedgehog then sits in its boat.
 */
export function playGreeting(
  layer: HTMLElement,
  { figure, home }: Stage,
  onEnd: () => void,
): () => void {
  const cues = createCues();
  const stand = poser(figure);
  const box = middleOf({ width: window.innerWidth, height: window.innerHeight });
  const place = home.getBoundingClientRect();

  putFigure(figure, box);
  stand("comes");
  leap(figure, {
    steps: wayUp(box, place, window.innerWidth).toReversed(),
    delay: 0,
    duration: LEAP_MS,
  });
  setAway(home, true);
  cues.after(LEAP_MS, () => {
    stand("cheers");
  });
  hop([figure], { delay: GLAD, times: HOPS, high: box.height * HIGH });
  const ball = layBall(layer, { figure: box });
  if (ball) {
    rollUp(ball, figure, ROLLS);
    goHome(ball, place, ROLLS);
  }
  cues.after(ROLLS + HOME_MS, () => {
    landAtHome(home);
    onEnd();
  });
  return () => {
    cues.end();
    setAway(home, false);
  };
}
