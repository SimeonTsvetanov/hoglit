// The way out of the room: the hedgehog leaps from its rug back into its boat, over the shelf, which can be used all the while.
import { isStill } from "../../../shell/look/index.ts";
import { findAtHome, landAtHome, setAway } from "../opening/at-home.ts";
import type { Box } from "../opening/ball.ts";
import { thrownTo } from "../opening/thrown.ts";

const LEAP_MS = 420;
/** So high over its boat it falls into it, by its height there. */
const FALL = 0.35;

/** Lets it leap when this page of the room goes. Called while the page is still there; what is seen decides itself right after. */
export function leapHome(page: Element): void {
  const figure = page.querySelector(".room-hedgehog");
  const isInSight =
    page.matches('[data-door="open"]') && !page.querySelector('.room-camera[data-turned="true"]');
  if (figure === null || !isInSight || isStill()) return;
  const from = figure.getBoundingClientRect();
  const copy = figure.cloneNode(true) as SVGSVGElement;
  // The shelf is on top again only when all of this drawing is done, and nothing has been painted by then.
  queueMicrotask(() => {
    const home = findAtHome();
    const to = home?.getBoundingClientRect();
    if (home === null || to === undefined || !canBeSeen(home, to)) return;
    fly({ copy, from, home, to });
  });
}

/** Tells whether its boat is in the window, and no other screen lies over it. */
const canBeSeen = (home: Element, { width, bottom }: DOMRect): boolean =>
  width > 0 && bottom > 0 && home.closest("[inert]") === null;

interface Leap {
  readonly copy: SVGSVGElement;
  readonly from: Box;
  readonly home: SVGSVGElement;
  readonly to: Box;
}

function fly({ copy, from, home, to }: Leap): void {
  copy.setAttribute("class", "flight hedgehog leaping-home");
  Object.assign(copy.style, {
    left: `${String(from.left)}px`,
    top: `${String(from.top)}px`,
    width: `${String(from.width)}px`,
    height: `${String(from.height)}px`,
  });
  document.body.append(copy);
  setAway(home, true);
  const x = to.left + to.width / 2 - from.left - from.width / 2;
  const y = to.top + to.height - from.top - from.height;
  const over = Math.min(to.height * FALL, Math.max(14, to.top * 0.5));
  const steps = thrownTo({ x, y, size: to.width / from.width }, Math.max(0, y) + over);
  const flight = copy.animate(
    steps.map((step) => ({
      transform: `translate(${step.x.toFixed(1)}px, ${step.y.toFixed(1)}px) scale(${step.size.toFixed(4)})`,
    })),
    { duration: LEAP_MS, fill: "both" },
  );
  const ended = new AbortController();
  const land = (): void => {
    ended.abort();
    copy.remove();
    setAway(home, false);
    landAtHome(home);
  };
  flight.addEventListener("finish", land, { signal: ended.signal });
  // Whoever touches the shelf goes on with something else, and the touch counts there.
  for (const touch of ["pointerdown", "keydown", "wheel"]) {
    window.addEventListener(touch, land, { capture: true, signal: ended.signal });
  }
}
