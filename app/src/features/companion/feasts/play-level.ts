// A new level: the hedgehog leaps out of its boat into the middle, a gift comes down on a parachute, it catches it, hops with it, and
// takes it home. A touch ends it.
import { findAtHome, landAtHome, setAway } from "../opening/at-home.ts";
import { createCues } from "../opening/cues.ts";
import { leap } from "../opening/leap.ts";
import { poser } from "../opening/poses.ts";
import { wayUp } from "../opening/way-up.ts";
import { findFeastPieces, findPiece, hop, HOP_MS, putFigure, showWords } from "./feast-pieces.ts";
import { middleOf } from "./figure-place.ts";
import { burst } from "./sparks.tsx";

/** In milliseconds. */
const COVER_MS = 200;
const LEAP_MS = 460;
const FALLS = 180;
const FALL_MS = 1500;
const CAUGHT = FALLS + FALL_MS;
const HOPS = CAUGHT + 260;
const GOES = CAUGHT + 2100;
const OVER = GOES + LEAP_MS;

/**
 * Plays it in this element.
 *
 * @returns The function that ends it at once.
 */
export function playLevel(layer: HTMLElement, onEnd: () => void): () => void {
  const pieces = findFeastPieces(layer);
  const { veil, figure, words } = pieces;
  const stand = poser(figure);
  const home = findAtHome();
  const cues = createCues();
  const box = middleOf({ width: window.innerWidth, height: window.innerHeight });
  const way = wayUp(box, home?.getBoundingClientRect(), window.innerWidth);

  putFigure(figure, box);
  setAway(home, true);
  stand("waits");
  veil.animate({ opacity: ["0", "1"] }, { duration: COVER_MS, fill: "both" });
  leap(figure, { steps: way.toReversed(), delay: 0, duration: LEAP_MS });
  letFall(layer, box.top + box.height);
  cues.after(CAUGHT, () => {
    stand("cheers");
  });
  figure.animate(
    { scale: ["1", "1.1 0.86", "0.96 1.06", "1"] },
    { delay: CAUGHT, duration: 260, easing: "ease-out" },
  );
  burst(layer, {
    x: box.left + box.width / 2,
    y: box.top,
    far: box.width * 0.85,
    delay: CAUGHT,
  });
  words.style.top = `${(box.top + box.height + 8).toFixed(0)}px`;
  showWords(words, { from: CAUGHT, until: GOES });
  hop([figure], { delay: HOPS, times: 3, high: box.height * 0.16 });
  cues.after(GOES, () => {
    leap(figure, { steps: way, delay: 0, duration: LEAP_MS });
    veil.animate({ opacity: ["1", "0"] }, { duration: LEAP_MS, fill: "both" });
  });
  cues.after(OVER, () => {
    onEnd();
    landAtHome(home);
  });
  for (const touch of ["pointerdown", "keydown"]) {
    window.addEventListener(touch, onEnd, { capture: true, signal: cues.signal });
  }
  return () => {
    cues.end();
    setAway(home, false);
  };
}

/** The gift comes from above the window, swings on its parachute, and that flies away when the gift is caught. */
function letFall(layer: HTMLElement, high: number): void {
  const gift = findPiece(layer, ".feast-gift");
  gift.animate(
    { translate: [`0 ${(-high).toFixed(0)}px`, "0 0"] },
    { delay: FALLS, duration: FALL_MS, fill: "both", easing: "cubic-bezier(0.3, 0.35, 0.6, 1)" },
  );
  gift.animate(
    { rotate: ["9deg", "-9deg", "7deg", "-5deg", "3deg", "0deg"] },
    { delay: FALLS, duration: FALL_MS, easing: "ease-in-out" },
  );
  findPiece(layer, ".feast-parachute").animate(
    { translate: ["0 0", "60% -160%"], rotate: ["0deg", "24deg"], opacity: ["1", "0"] },
    { delay: CAUGHT, duration: 3 * HOP_MS, fill: "forwards", easing: "ease-in" },
  );
}
