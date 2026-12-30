// Makes what no style can hold on a page smaller: a table of many columns, a long formula. How wide such a box is, only the
// browser knows, and only once it has laid it out. What is too high is the business of divide-tables.ts.
import type { StyledElement } from "./cleaning/clean-chapter.ts";
import { divideTables } from "./divide-tables.ts";
import { findHeadings } from "./fit-headings.ts";
import { applyRemedy, type Remedy } from "./remedy.ts";

/** What is as wide as its columns, however narrow the page is. A formula is it too, but the browser calls each sign in it so. */
const RIGID = /^(?:inline-)?table$/;

/**
 * Creates a function that fits the boxes in a body to its pages. It is to be called after each layout, and first takes back
 * what it did the time before: the window or a picture may have a new size since.
 *
 * @param isRoll - Whether the text goes on without an end: then nothing is too high, and no table is divided.
 */
export function createBoxFitter(isRoll = false): (body: HTMLElement) => void {
  let takeBack: (() => void)[] = [];
  return (body) => {
    // From the last to the first, because a later one can have changed what an earlier one had set.
    for (const undo of takeBack.toReversed()) undo();
    takeBack = [];
    const view = windowOf(body);
    if (view === undefined) return;
    // The pictures first, because the width of the boxes around them follows from theirs.
    takeBack.push(...findPictures(body, view).map(applyRemedy));
    takeBack.push(...findHeadings(body, view).map(applyRemedy));
    const boxes = findBoxes(body, view);
    takeBack.push(...boxes.map(applyRemedy));
    // Once more, because the spaces in a formula do not get narrower as fast as its letters.
    if (boxes.length > 0) takeBack.push(...findBoxes(body, view).map(applyRemedy));
    if (isRoll) return;
    // The height last, because a box that was made smaller is less high too. Again until nothing is found: a table that stands
    // in another one is found once that is opened.
    const open = () => divideTables(body, view);
    for (let opened = open(); opened.length > 0; opened = open()) takeBack.push(...opened);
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
 * Finds the pictures that need another limit than our styles give them.
 *
 * Only a share of the width lets a picture get narrower with the column of a table. With the word that our styles give it, it
 * makes the box too wide, and all of that is made smaller. Where they give a share themselves (page-styles.ts says when), the
 * margins of the picture are not counted.
 */
function findPictures(body: HTMLElement, view: Window): readonly Remedy[] {
  const isInRigid = (element: Element): boolean => {
    const { parentElement: around } = element;
    if (around === null || around === body) return false;
    return RIGID.test(view.getComputedStyle(around).display) || isInRigid(around);
  };
  const roomFor = measureRoom(body, isReadFromRight(body, view));
  return [...body.querySelectorAll<StyledElement>("img, svg:not(svg svg)")].flatMap((element) => {
    const { maxWidth, marginLeft, marginRight } = view.getComputedStyle(element);
    const isShare = /\d/.test(maxWidth);
    if (!isShare && isInRigid(element)) return [{ element, property: "max-width", value: "100%" }];
    const [box] = element.getClientRects();
    if (!isShare || box === undefined || box.width <= roomFor(box) + 1) return [];
    // Never less than a quarter: margins that were made for a wide page can leave nothing of the picture on a narrow one.
    const value = `min(${maxWidth}, max(25%, 100% - ${marginLeft} - ${marginRight}))`;
    return [{ element, property: "max-width", value }];
  });
}

/** Measures every box, and only then says what to do: a change in between would make the browser lay out all of it anew. */
function findBoxes(body: HTMLElement, view: Window): readonly Remedy[] {
  const { documentElement: root } = body.ownerDocument;
  const roomFor = measureRoom(body, isReadFromRight(body, view));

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
    // Its own lengths are told to an element as if nothing had been made smaller.
    const share = roomFor(box) / Math.max(box.width, element.scrollWidth * measureZoom(element));
    // Less than a hundredth too much is the rounding of the browser.
    if (share >= 0.99) continue;
    remedies.push({ element, property: "zoom", value: (ownZoomOf(element) * share).toFixed(3) });
  }
  // Where one stands in another, the inner one is what makes the outer one too wide.
  return remedies.filter(
    ({ element, property }) =>
      property === "display" ||
      !remedies.some((other) => other.element !== element && element.contains(other.element)),
  );
}

/** Returns how much smaller an element has been made itself. It is always our doing: the cleaning leaves no `zoom` of the book. */
function ownZoomOf({ style }: StyledElement): number {
  return Number(style.zoom) || 1;
}

/** Returns how much smaller an element is drawn, by its own zoom and by that of all the boxes around it. */
function measureZoom(element: StyledElement): number {
  let zoom = 1;
  for (let one: Element | null = element; one !== null; one = one.parentElement) {
    zoom *= ownZoomOf(one as StyledElement); // because around it stands only HTML, or a formula
  }
  return zoom;
}

function isReadFromRight(body: HTMLElement, view: Window): boolean {
  return view.getComputedStyle(body).direction === "rtl";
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
