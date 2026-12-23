// The way through a screen with the Tab key alone.

/** An element that can have the focus. A link in a drawing is one too. */
export type Stop = HTMLElement | SVGElement;

/** Says whether the focus is on an element that a check can give it back to. */
export function isStop(element: Element | null): element is Stop {
  return element instanceof HTMLElement || element instanceof SVGElement;
}

/**
 * Presses Tab from where the focus is and gives each element it stops at. It ends when the focus leaves the screen, as
 * it should after the last stop, or when it comes to a stop a second time: then the focus is still in the screen.
 */
export async function* walkWithTab(screen: Element): AsyncGenerator<Stop> {
  const stops = new Set<Element>();
  for (;;) {
    await window.pressKey("Tab");
    const stop = document.activeElement;
    if (!isStop(stop) || !screen.contains(stop) || stops.has(stop)) return;
    stops.add(stop);
    yield stop;
  }
}
