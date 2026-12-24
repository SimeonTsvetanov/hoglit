// What a person sees on a screen: lines of text, controls, and the page of a book. Everything a check looks at comes from
// here.

/** One line of text, one control, or the page of a book, at the place where it is drawn. */
export interface Drawn {
  readonly kind: "line" | "control" | "page";
  /** The control or the page itself, or the element that holds the text. */
  readonly element: Element;
  /** How a message calls it. */
  readonly name: string;
  /** Where it stands now: scrolling moves it. */
  readonly box: () => DOMRect;
}

/** What a person can press, choose or type into. */
export const CONTROLS =
  "a[href], button, input, select, textarea, summary, [contenteditable=''], [contenteditable='true'], [role='button'], [tabindex='0']";

/**
 * Calls an element so that a person finds it: a control by what stands on it, `button “Close”`, anything else by its tag
 * and class, `div.veil`, and one without a class by its place, `circle in svg.picture`.
 */
export function nameOf(element: Element): string {
  if (element === document.documentElement) return "the window";
  const tag = element.localName;
  const label = labelOf(element).trim().replaceAll(/\s+/g, " ");
  if (element.matches(CONTROLS) && label !== "") return `${tag} ${quote(label)}`;
  if (element.classList.length > 0) return [tag, ...element.classList].join(".");
  const around = element.parentElement?.closest("[class]");
  return around ? `${tag} in ${nameOf(around)}` : tag;
}

/** Something to type into or to choose from. Its words are no text of the page, and its label may stand beside it. */
export function isField(
  element: Element,
): element is HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement {
  return (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement
  );
}

function labelOf(element: Element): string {
  const own = element.getAttribute("aria-label");
  if (own !== null) return own;
  return ((isField(element) ? element.labels?.[0] : undefined) ?? element).textContent;
}

/** Puts a text into quotation marks, shortened when it is long. */
export function quote(text: string): string {
  const LONGEST = 40;
  return `“${text.length > LONGEST ? `${text.slice(0, LONGEST)}…` : text}”`;
}

/** Hidden from the eye on purpose, for a screen reader only: it stands in the usual box of one pixel. */
function isForScreenReaders(element: Element): boolean {
  const { width, height } = element.getBoundingClientRect();
  const isPixel = width <= 1 && height <= 1 && getComputedStyle(element).overflowX !== "visible";
  return isPixel || (element.parentElement !== null && isForScreenReaders(element.parentElement));
}

/** Says whether an element is there for the eye. */
export function isDrawn(element: Element): boolean {
  return (
    element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
    !isForScreenReaders(element)
  );
}

/**
 * Says whether a line lies below the last one that a shortened text shows. An element says with `data-shortened` that its text
 * is cut on purpose and stands whole elsewhere: the lines after the cut are for nobody.
 */
function isCutOnPurpose(element: Element, { top, height }: DOMRect): boolean {
  const holder = element.closest("[data-shortened]");
  return (
    holder !== null &&
    [element, holder].some((one) => top + height / 2 > one.getBoundingClientRect().bottom)
  );
}

/** Lists the lines of text on a screen. A text that wraps is several lines, each with a box of its own. */
export function linesOf(screen: Element): readonly Drawn[] {
  const lines: Drawn[] = [];
  const walker = document.createTreeWalker(screen, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const element = walker.currentNode.parentElement;
    const text = walker.currentNode.textContent?.trim() ?? "";
    if (element === null || text === "" || !isDrawn(element)) continue;
    const range = document.createRange();
    range.selectNodeContents(walker.currentNode);
    for (const [index, line] of [...range.getClientRects()].entries()) {
      // A space at the end of a line can have a box without a width.
      if (line.width === 0 || isCutOnPurpose(element, line)) continue;
      const box = (): DOMRect => range.getClientRects()[index] ?? new DOMRect();
      lines.push({ kind: "line", element, name: quote(text), box });
    }
  }
  return lines;
}

/** Lists the controls of a screen that a person can use now. */
export function controlsOf(screen: Element): readonly Drawn[] {
  return [...screen.querySelectorAll(CONTROLS)]
    .filter((element) => isDrawn(element) && !isTurnedOff(element))
    .map((element) => ({
      kind: "control",
      element,
      name: nameOf(element),
      box: () => element.getBoundingClientRect(),
    }));
}

/**
 * Lists the pages of books that a screen shows. Their text stands in a frame that nobody can look into from here, so a check
 * judges the page as one thing.
 */
export function pagesOf(screen: Element): readonly Drawn[] {
  return [...screen.querySelectorAll("[data-book-pages]")].filter(isDrawn).map((element) => ({
    kind: "page",
    element,
    name: "The page of the book",
    box: () => element.getBoundingClientRect(),
  }));
}

/** Says whether an element belongs to a control that cannot be used now. WCAG asks for no contrast there. */
export function isTurnedOff(element: Element): boolean {
  return element.closest(":disabled, [aria-disabled='true'], [inert]") !== null;
}

/** How far apart a box is probed at most, in CSS pixels: about the width of a letter. */
const STEP = 12;
/** Lists the places at which a box is probed, in the window. */
export function pointsIn({ left, top, width, height }: DOMRect): readonly DOMPoint[] {
  const columns = placesAlong(left, width);
  return placesAlong(top, height).flatMap((y) => columns.map((x) => new DOMPoint(x, y)));
}

function placesAlong(start: number, size: number): readonly number[] {
  // The rim stays out, because neighbours may touch there: a fifth of a short side, one step of a long one.
  const rim = Math.min(size / 5, STEP);
  const inner = size - 2 * rim;
  const steps = Math.max(2, Math.ceil(inner / STEP));
  return Array.from({ length: steps + 1 }, (_, step) => start + rim + (inner * step) / steps);
}
