// The check "cut": all of every text and control can be seen, if need be by scrolling down.
import { CONTROLS, controlsOf, type Drawn, linesOf, nameOf } from "./drawn.ts";
import { findWhatCuts } from "./holders.ts";

/** Finds what is wider than its page, cut off by a box, or drawn where no scrolling reaches. */
export function findCut(screen: Element): readonly string[] {
  const lines = linesOf(screen);
  return [
    ...findTooWide(screen),
    ...[...lines, ...controlsOf(screen)].flatMap(describeCut),
    ...lines.flatMap(describeOutsideControl),
  ];
}

function findTooWide(screen: Element): readonly string[] {
  const { scrollWidth, clientWidth } = screen;
  if (scrollWidth <= clientWidth) return [];
  return [
    `The screen is ${String(scrollWidth)} px wide and its page only ${String(clientWidth)}. ` +
      `Let the widest thing shrink or wrap; put a decoration into a box that clips it.`,
  ];
}

function describeCut(drawn: Drawn): readonly string[] {
  const holder = findWhatCuts(drawn);
  if (holder === undefined) return [];
  return [
    `${drawn.name} reaches over the edge of ${nameOf(holder)}, and nobody can scroll to the rest. ` +
      `Let the text wrap, let the box grow, or let it scroll.`,
  ];
}

/** A label that sticks out of its button is not cut off, but it looks broken and lies on what stands beside. */
function describeOutsideControl({ element, name, box }: Drawn): readonly string[] {
  const control = element.closest(CONTROLS);
  if (control === null) return [];
  const { display, overflowX } = getComputedStyle(control);
  // A link in a line is no higher than its own letters, and what a box cuts or scrolls is for `describeCut` to judge.
  if (display === "inline" || overflowX !== "visible") return [];
  const [inner, outer] = [box(), control.getBoundingClientRect()];
  const isInside =
    inner.left >= outer.left - 1 &&
    inner.right <= outer.right + 1 &&
    inner.top >= outer.top - 1 &&
    inner.bottom <= outer.bottom + 1;
  return isInside
    ? []
    : [
        `${name} sticks out of its ${control.localName}. Give that no fixed size, only a smallest one.`,
      ];
}
