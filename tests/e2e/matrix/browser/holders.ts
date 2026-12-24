// The boxes that hold a drawn thing: some cut off what reaches over their edge, some let a person scroll to it.
import type { Drawn } from "./drawn.ts";

/** What a box does with something that reaches over its edge. `hidden` can be scrolled by code only, so it cuts. */
type Edge = "open" | "cuts" | "scrolls";

/** An element, or the window, and what it does with what it holds. */
interface Holder {
  readonly element: Element;
  readonly edges: Readonly<Record<Direction, Edge>>;
}

const DIRECTIONS = ["across", "down"] as const;
type Direction = (typeof DIRECTIONS)[number];

/** A stretch along one direction, in CSS pixels from the edge of the window. */
interface Span {
  readonly start: number;
  readonly end: number;
}

/** The browser rounds to half a pixel, and less than a whole one is no part of a letter. */
const TOLERANCE = 1;

function spanOf({ left, right, top, bottom }: DOMRect, direction: Direction): Span {
  return direction === "across" ? { start: left, end: right } : { start: top, end: bottom };
}

/** The span that a holder shows: its box without border and scroll bar. */
function insideOf({ element }: Holder, direction: Direction): Span {
  const [border, size] =
    direction === "across"
      ? [element.clientLeft, element.clientWidth]
      : [element.clientTop, element.clientHeight];
  // The box of the page moves when the window scrolls; the window itself does not.
  const isWindow = element === document.documentElement;
  const start = isWindow ? 0 : spanOf(element.getBoundingClientRect(), direction).start + border;
  return { start, end: start + size };
}

function edgeOf(overflow: string, display: string): Edge {
  // `overflow` means nothing to a piece of a line, such as a word in <em>.
  if (overflow === "visible" || display === "inline") return "open";
  return overflow === "auto" || overflow === "scroll" ? "scrolls" : "cuts";
}

/** An element taken out of the flow stands not in its parent but in the nearest ancestor that has a position, if any. */
function outerOf(element: Element): Element | null {
  const { position } = getComputedStyle(element);
  const isOutOfFlow = position === "absolute" || position === "fixed";
  return isOutOfFlow && element instanceof HTMLElement
    ? element.offsetParent
    : element.parentElement;
}

/** Lists what holds a drawn thing, from the inside out, the window last. */
function holdersOf({ element, kind }: Pick<Drawn, "element" | "kind">): readonly Holder[] {
  const holders: Holder[] = [];
  // A line of text is held by its own element first.
  let one = kind === "line" ? element : outerOf(element);
  let last = element;
  // What the body and the page say about overflow, the browser does to the window.
  while (one !== null && one !== document.body && one !== document.documentElement) {
    const { overflowX, overflowY, display } = getComputedStyle(one);
    const edges = { across: edgeOf(overflowX, display), down: edgeOf(overflowY, display) };
    holders.push({ element: one, edges });
    last = one;
    one = outerOf(one);
  }
  // A fixed thing stays when the window scrolls. The window could scroll sideways, but no page may ask for that.
  const down = getComputedStyle(last).position === "fixed" ? "cuts" : "scrolls";
  return [...holders, { element: document.documentElement, edges: { across: "cuts", down } }];
}

/** How far a box is scrolled along a direction, and how far it can be. */
function scrollOf({ element }: Holder, direction: Direction): { done: number; most: number } {
  const { scrollLeft, scrollWidth, clientWidth, scrollTop, scrollHeight, clientHeight } = element;
  return direction === "across"
    ? { done: scrollLeft, most: scrollWidth - clientWidth }
    : { done: scrollTop, most: scrollHeight - clientHeight };
}

/**
 * Follows the two ends of a drawn thing outwards from box to box. `nearest` and `farthest` are the stretch in which
 * scrolling can put an end. Both ends of what does not scroll have to be inside; what scrolls is seen piece by piece.
 */
function findCutAlong(direction: Direction, drawn: Drawn): Element | undefined {
  const { start, end } = spanOf(drawn.box(), direction);
  for (const place of [start, end]) {
    let [nearest, farthest] = [place, place];
    for (const holder of holdersOf(drawn)) {
      const edge = holder.edges[direction];
      if (edge === "open") continue;
      if (edge === "scrolls") {
        const { done, most } = scrollOf(holder, direction);
        nearest -= most - done;
        farthest += done;
      }
      const inside = insideOf(holder, direction);
      nearest = Math.max(nearest, inside.start - TOLERANCE);
      farthest = Math.min(farthest, inside.end + TOLERANCE);
      if (nearest > farthest) return holder.element;
    }
  }
  return undefined;
}

/** Finds the box that cuts off a part of a drawn thing which no scrolling brings back, if there is one. */
export function findWhatCuts(drawn: Drawn): Element | undefined {
  return findCutAlong("across", drawn) ?? findCutAlong("down", drawn);
}

/** What a thing asks to have in view with it (`scroll-margin`), such as the height of a bar that lies over the lower edge. */
function withRoom({ start, end }: Span, { element }: Drawn, direction: Direction): Span {
  const { scrollMarginTop, scrollMarginBottom, scrollMarginLeft, scrollMarginRight } =
    getComputedStyle(element);
  const [before, after] =
    direction === "across"
      ? [scrollMarginLeft, scrollMarginRight]
      : [scrollMarginTop, scrollMarginBottom];
  return { start: start - Number.parseFloat(before), end: end + Number.parseFloat(after) };
}

/**
 * Scrolls all that a person can scroll until a drawn thing stands in the middle, where it would be read. The browser counts
 * the room it asks for in the same way when it brings a control with the focus into view.
 */
export function bringIntoView(drawn: Drawn): void {
  const middleOf = ({ start, end }: Span): number => (start + end) / 2;
  for (const holder of holdersOf(drawn)) {
    const distance = (direction: Direction): number =>
      holder.edges[direction] === "scrolls"
        ? middleOf(withRoom(spanOf(drawn.box(), direction), drawn, direction)) -
          middleOf(insideOf(holder, direction))
        : 0;
    holder.element.scrollBy({
      left: distance("across"),
      top: distance("down"),
      behavior: "instant",
    });
  }
}

/** Says whether all of a drawn thing is in view now, so that a picture shows it. */
export function isInView(drawn: Drawn): boolean {
  return holdersOf(drawn).every((holder) =>
    DIRECTIONS.every((direction) => {
      if (holder.edges[direction] === "open") return true;
      const { start, end } = spanOf(drawn.box(), direction);
      const inside = insideOf(holder, direction);
      return start >= inside.start && end <= inside.end;
    }),
  );
}

/** Does work that scrolls, and puts every box around and inside the screen back where it was. */
export async function keepScroll<Found>(
  screen: Element,
  work: () => Found | Promise<Found>,
): Promise<Found> {
  // As for a line of text, the list begins with the element itself: a screen is a box that scrolls.
  const around = holdersOf({ element: screen, kind: "line" }).map(({ element }) => element);
  const places = [...around, ...screen.querySelectorAll("*")].map((element) => ({
    element,
    left: element.scrollLeft,
    top: element.scrollTop,
  }));
  try {
    return await work();
  } finally {
    for (const { element, left, top } of places) {
      element.scrollTo({ left, top, behavior: "instant" });
    }
  }
}
