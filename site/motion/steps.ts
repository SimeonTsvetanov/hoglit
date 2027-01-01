// The one script of the website (docs/STACK.md, "The public layer"). On the home page a light push leads to the next picture, and the
// page stops exactly there: a push of the wheel or the touchpad, of a finger, or of a key. Without this file the page scrolls as
// any other.
import { listenForFingers } from "./finger.ts";
import { glideTo, type Glide } from "./glide.ts";
import { listenForPushes } from "./pushes.ts";
import { findNearestStop, findNextStop, scrollsFreely, type Way } from "./stops.ts";

/** What a wheel means by one line and by one page, in pixels. Few browsers still count so. */
const LINE = 33;
const PAGE = 800;
/** A page that has stood still for so long, in milliseconds, has come to the end of its scroll. */
const STILL = 140;

const isNewPush = listenForPushes();
let underWay: { readonly glide: Glide; readonly way: Way } | undefined;
let isHeld = false;
/** Whether the last push of the wheel led to a picture. What is left of it must not scroll the page further. */
let isStepping = false;
let waiting = 0;
let lastPlace = window.scrollY;
let lastWay: Way = 1;

window.addEventListener("wheel", answerWheel, { passive: false });
window.addEventListener("scroll", awaitStillness, { passive: true });
// A link to a place on the page goes before the way that had begun.
window.addEventListener("hashchange", endGlide);
listenForFingers({
  isForTheBrowser: (push) => {
    const stops = listStops();
    const isAtTheTop = push < 0 && window.scrollY <= 0; // where a pull loads the page again
    return isAtTheTop || isEnlarged() || scrollsFreely(stops, window.scrollY, push);
  },
  onHold: () => {
    isHeld = true;
    endGlide();
  },
  onLeave: (push) => {
    isHeld = false;
    goOn(push === 0 ? undefined : wayOf(push));
  },
});

function answerWheel(event: WheelEvent): void {
  const push = measurePush(event);
  if (push === 0 || isForSomethingElse(event)) return;
  const isNew = isNewPush({ at: event.timeStamp, by: push });
  const way = wayOf(push);
  const isRestOfAStep = isStepping && !isNew;
  isStepping =
    isRestOfAStep || underWay !== undefined || !scrollsFreely(listStops(), window.scrollY, push);
  if (!isStepping) return;

  event.preventDefault();
  if (isNew && underWay?.way !== way) goOn(way);
}

/** Whatever else moved the page, a key, the bar at its side or a stroke from below: it is led on to a whole picture. */
function awaitStillness(): void {
  const place = window.scrollY;
  if (place !== lastPlace) lastWay = wayOf(place - lastPlace);
  lastPlace = place;
  window.clearTimeout(waiting);
  if (underWay !== undefined || isHeld) return;
  waiting = window.setTimeout(() => {
    const stops = listStops();
    const isFree = scrollsFreely(stops, window.scrollY, 1);
    const isThere = Math.abs((findNearestStop(stops, window.scrollY) ?? 0) - window.scrollY) < 2;
    if (!isFree && !isThere && !isEnlarged()) goOn(lastWay);
  }, STILL);
}

/** Leads to the next stop this way, or back to the nearest one. */
function goOn(way?: Way): void {
  const stops = listStops();
  const nearest = findNearestStop(stops, window.scrollY);
  const next = way === undefined ? undefined : findNextStop(stops, window.scrollY, way);
  const target = next ?? nearest;
  if (target === undefined) return;
  underWay?.glide.stop();
  underWay = { glide: glideTo(target, endGlide), way: way ?? wayOf(target - window.scrollY) };
}

function endGlide(): void {
  underWay?.glide.stop();
  underWay = undefined;
}

/** Returns where the stops are now. There are none while the page stands still, or where the browser cannot move it. */
function listStops(): readonly number[] {
  if (document.querySelector(".voyage-stop")?.getClientRects().length !== 1) return [];
  return [...document.querySelectorAll(".stop")]
    .map((stop) => stop.getBoundingClientRect().top + window.scrollY)
    .toSorted((a, b) => a - b);
}

function measurePush({ deltaY, deltaMode }: WheelEvent): number {
  if (deltaMode === WheelEvent.DOM_DELTA_LINE) return deltaY * LINE;
  return deltaMode === WheelEvent.DOM_DELTA_PAGE ? deltaY * PAGE : deltaY;
}

/** Making the page larger, moving a row sideways and scrolling in an open menu stay with the browser. */
function isForSomethingElse({ ctrlKey, shiftKey, deltaX, deltaY, target }: WheelEvent): boolean {
  if (ctrlKey || shiftKey || isEnlarged() || Math.abs(deltaX) > Math.abs(deltaY)) return true;
  return target instanceof Element && target.closest("[popover]") !== null;
}

/** Whoever has made the page larger with two fingers looks at a part of it, and moves as they like. */
function isEnlarged(): boolean {
  return (window.visualViewport?.scale ?? 1) > 1.01;
}

function wayOf(push: number): Way {
  return push > 0 ? 1 : -1;
}
