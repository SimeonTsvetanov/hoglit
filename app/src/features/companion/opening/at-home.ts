// The hedgehog that sits in its boat on the shelf (../ui/hero.tsx). While it is somewhere else, its place there is empty.

const AT_HOME = '.companion-hero[data-place="shelf"] .companion-hero-hedgehog';
const HELLO_MS = 280;

/** Finds it; missing while the shelf has no boat. */
export const findAtHome = (): HTMLElement | null => document.querySelector<HTMLElement>(AT_HOME);

/** Empties its place, because it is on its way, or fills it again. */
export function setAway(home: HTMLElement | null, isAway: boolean): void {
  if (isAway) home?.style.setProperty("visibility", "hidden");
  else home?.style.removeProperty("visibility");
}

/**
 * Shows that it has just landed there. Whatever else still moves this box ends: the browser moves a box by itself only while one
 * thing moves it, and with two it would draw the hedgehog anew in every frame.
 */
export function landAtHome(home: HTMLElement | null): void {
  for (const other of home?.getAnimations() ?? []) {
    if (other.playState !== "finished") other.cancel();
  }
  home?.animate(
    { transform: ["scale(1.12, 0.8)", "scale(0.96, 1.06)", "none"] },
    { duration: HELLO_MS, easing: "ease-out" },
  );
}
