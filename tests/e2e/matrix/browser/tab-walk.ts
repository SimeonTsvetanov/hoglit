// The way through a screen with the Tab key alone.

/** An element that can have the focus. A link in a drawing is one too. */
export type Stop = HTMLElement | SVGElement;

/** Says whether the focus is on an element that a check can give it back to. */
export function isStop(element: Element | null): element is Stop {
  return element instanceof HTMLElement || element instanceof SVGElement;
}

/** A field for a time or a date is one element with a Tab stop for each part, such as the hour. None has more parts. */
const MOST_PARTS = 10;

/** Presses Tab until the focus is on another element. It stays where it is only when something holds it there. */
async function goOn(): Promise<Element | null> {
  const from = document.activeElement;
  for (let press = 0; press < MOST_PARTS && document.activeElement === from; press += 1) {
    await window.pressKey("Tab");
  }
  return document.activeElement;
}

/**
 * Presses Tab from where the focus is and gives each element it stops at. It ends when the focus leaves the screen, as
 * it should after the last stop, or when it comes to a stop a second time: then the focus is still in the screen.
 */
export async function* walkWithTab(screen: Element): AsyncGenerator<Stop> {
  const stops = new Set<Element>();
  for (;;) {
    const stop = await goOn();
    if (!isStop(stop) || !screen.contains(stop) || stops.has(stop)) return;
    stops.add(stop);
    yield stop;
  }
}
