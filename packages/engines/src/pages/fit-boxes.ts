// Makes what no style can hold on a page smaller: a table of many columns, a long formula, a grid with columns of fixed
// width. How wide such a box is, only the browser knows, and only once it has laid it out.
import type { StyledElement } from "./cleaning/clean-chapter.ts";

/** What is as wide as its columns, however narrow the page is. A formula is it too, but the browser calls each sign in it so. */
const RIGID = /^(?:inline-)?(?:table|grid|flex)$/;

/** What does not fit, and the style that makes it. */
interface Remedy {
  readonly element: StyledElement;
  readonly property: "zoom" | "display" | "max-width";
  readonly value: string;
}

/**
 * Creates a function that fits the boxes in a body to its pages. It is to be called after each layout, and first takes back
 * what it did the time before: the window or a picture may have a new size since.
 */
export function createBoxFitter(): (body: HTMLElement) => void {
  let takeBack: readonly (() => void)[] = [];
  return (body) => {
    for (const undo of takeBack) undo();
    // The pictures first, because the width of the boxes around them follows from theirs.
    takeBack = [...findPictures(body).map(apply), ...findBoxes(body).map(apply)];
  };
}

/** Sets the style, and returns the function that takes it back. */
function apply({ element: { style }, property, value }: Remedy): () => void {
  // The element can have a style of its own there. Where it has none, "" takes ours away.
  const before = [style.getPropertyValue(property), style.getPropertyPriority(property)] as const;
  style.setProperty(property, value, "important");
  return () => {
    style.setProperty(property, ...before);
  };
}

/** Returns the window of a page, or `undefined` when nothing was tried for its lines yet: there a page is as high as it is wide here. */
function windowOf(body: HTMLElement): (Window & typeof globalThis) | undefined {
  const { defaultView } = body.ownerDocument;
  if (defaultView === null) return undefined;
  const isAcross = defaultView.getComputedStyle(body).writingMode === "horizontal-tb";
  return isAcross ? defaultView : undefined;
}

/**
 * Finds the pictures in a box that is as wide as its columns. Only a share of the width lets such a picture get narrower
 * with its column. With the word that our styles give it, it makes the box too wide, and all of that is made smaller.
 */
function findPictures(body: HTMLElement): readonly Remedy[] {
  const view = windowOf(body);
  if (view === undefined) return [];
  const isInRigid = (element: Element): boolean => {
    const { parentElement: around } = element;
    if (around === null || around === body) return false;
    return RIGID.test(view.getComputedStyle(around).display) || isInRigid(around);
  };
  return [...body.querySelectorAll<StyledElement>("img, svg:not(svg svg)")]
    .filter((picture) => !/\d/.test(view.getComputedStyle(picture).maxWidth) && isInRigid(picture))
    .map((element) => ({ element, property: "max-width", value: "100%" }));
}

/** Measures every box, and only then says what to do: a change in between would make the browser lay out all of it anew. */
function findBoxes(body: HTMLElement): readonly Remedy[] {
  const view = windowOf(body);
  if (view === undefined) return [];
  const { documentElement: root } = body.ownerDocument;
  const roomFor = measureRoom(body, view.getComputedStyle(body).direction === "rtl");

  const remedies: Remedy[] = [];
  for (const element of body.querySelectorAll<StyledElement>("*")) {
    const { display } = view.getComputedStyle(element);
    const [box] = element.getClientRects();
    if (box === undefined) continue;
    // A box in a line stands on one page, and the end of a long one would be seen on none. As a block it can be divided.
    if (display.startsWith("inline-") && box.height > root.clientHeight) {
      remedies.push({ element, property: "display", value: display.replace("inline-", "") });
    }
    if (!RIGID.test(display) && element.localName !== "math") continue;
    const share = roomFor(box) / Math.max(box.width, element.scrollWidth);
    // Less than a hundredth too much is the rounding of the browser.
    if (share >= 0.99) continue;
    remedies.push({ element, property: "zoom", value: share.toFixed(3) });
  }
  // Where one stands in another, the inner one is what makes the outer one too wide.
  return remedies.filter(
    ({ element, property }) =>
      property === "display" ||
      !remedies.some((other) => other.element !== element && element.contains(other.element)),
  );
}

/** Returns a function that tells how much room there is from the beginning of a box to the edge of the text on its page. */
function measureRoom(body: HTMLElement, isFromRight: boolean): (box: DOMRect) => number {
  const columns = [...body.getClientRects()];
  return (box) => {
    const start = isFromRight ? box.right - 1 : box.left + 1;
    const column = columns.find(({ left, right }) => left <= start && start <= right);
    if (column === undefined) return Infinity; // the book has moved it out of the text, and that is its business
    return isFromRight ? box.right - column.left : column.right - box.left;
  };
}
