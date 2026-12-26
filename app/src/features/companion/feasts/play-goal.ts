// The goal of the day is reached: the bar fills, the heart beats, and the hedgehog hops in its boat, turns a
// somersault, and hearts and stars fly around it. It takes no touch: the shelf can be used all the while.
import { findAtHome, landAtHome, setAway } from "../opening/at-home.ts";
import { figureOf } from "../opening/ball.ts";
import { createCues } from "../opening/cues.ts";
import { poser } from "../opening/poses.ts";
import { findFeastPieces, hop, HOP_MS, putFigure, showWords } from "./feast-pieces.ts";
import { burst } from "./sparks.tsx";

/** In milliseconds. */
const FILL_MS = 520;
const HOPS = FILL_MS;
const TIMES = 4;
const HOPPED = HOPS + TIMES * HOP_MS;
const OVER = 2900;

/**
 * Plays it in this element.
 *
 * @returns The function that ends it at once.
 */
export function playGoal(layer: HTMLElement, onEnd: () => void): () => void {
  const { figure, words } = findFeastPieces(layer);
  const home = findAtHome();
  const cues = createCues();
  const place = home?.getBoundingClientRect();
  const day = home?.closest(".companion-hero")?.querySelector(".companion-day");
  const beats = beatHeart(day);

  if (place) {
    const box = figureOf(place);
    putFigure(figure, box);
    poser(figure)("cheers");
    setAway(home ?? null, true);
    hop([figure], { delay: HOPS, times: TIMES, high: box.height * 0.2 });
    // Over in the third hop, round its middle.
    figure.animate(
      { rotate: ["0deg", "360deg"], transformOrigin: ["50% 55%", "50% 55%"] },
      { delay: HOPS + 2 * HOP_MS, duration: HOP_MS, easing: "ease-in-out" },
    );
    burst(layer, {
      x: box.left + box.width / 2,
      y: box.top + box.height * 0.55,
      far: box.width * 0.95,
      delay: FILL_MS,
    });
    words.style.top = `${(place.bottom + 20).toFixed(0)}px`;
  }
  showWords(words, { from: FILL_MS, until: OVER });
  const stop = (): void => {
    cues.end();
    for (const beat of beats) beat.cancel();
    setAway(home, false);
  };
  cues.after(HOPPED, () => {
    figure.style.visibility = "hidden";
    setAway(home, false);
    landAtHome(home);
  });
  cues.after(OVER, onEnd);
  for (const touch of ["pointerdown", "keydown", "wheel"]) {
    window.addEventListener(touch, onEnd, { capture: true, signal: cues.signal });
  }
  return stop;
}

/** The last piece of the bar fills, and then the heart beats three times. Returns what to take away when the feast ends early. */
function beatHeart(day: Element | null | undefined): readonly Animation[] {
  const [bar, heart] = [day?.querySelector(".companion-day-read"), day?.querySelector(".icon")];
  return [
    bar?.animate(
      { transform: ["scaleX(0.6)", "scaleX(1)"] },
      { duration: FILL_MS, easing: "ease-in" },
    ),
    heart?.animate(
      { scale: ["1", "1.9", "1.2", "1.7", "1.1", "1.5", "1"] },
      { delay: FILL_MS, duration: 1300, easing: "ease-in-out" },
    ),
  ].filter((beat) => beat !== undefined);
}
