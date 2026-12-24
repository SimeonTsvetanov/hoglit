// Lets a browser divide a table that is higher than a page. Chromium and WebKit divide one between two pages, Firefox 162
// does not: without this file the reader would see the first page of a long table and none of the rest. No style tells
// beforehand what a browser can do, so what it has laid out is looked at.
import type { StyledElement } from "./cleaning/clean-chapter.ts";
import { applyRemedy } from "./remedy.ts";

/** What an element was in a table that has been opened. The styles below speak of it. */
type Part = "table" | "box" | "group" | "row" | "turned-row" | "cell";

/** One element of such a table. */
interface TablePart {
  readonly element: StyledElement;
  readonly part: Part;
  /** For a cell: how wide it was, and its margins, which keep it in its column. Both are shares of its row. */
  readonly column?: { readonly width: string; readonly margins: string };
}

/** Of the book itself there is no such attribute left, and no such property: the cleaning takes them out. */
const PART = "data-part";
const [WIDTH, MARGINS] = ["--column-width", "--column-margins"];

/**
 * The styles of an opened table, for the layer of ours. The parts of a table have no margins, no padding and no width of their
 * own, whatever the book says, and a height is only the least that they have. For another box all of that would count.
 */
export const OPENED_TABLE = `
  [${PART}] { display: block !important; height: auto !important; min-height: 0 !important; }
  [${PART}=group], [${PART}$=row] { margin: 0 !important; padding: 0 !important; width: auto !important; }
  [${PART}$=row] { display: flex !important; }
  [${PART}=turned-row] { flex-direction: row-reverse !important; }
  [${PART}=cell] { margin: var(${MARGINS}) !important; flex: 0 0 var(${WIDTH}) !important; }`;

/**
 * Opens each table that is higher than a page and stands on one all the same: each row becomes a box of its own, with its
 * cells side by side, as wide as they were. What is lost is the space between two rows, and a cell that reaches over several
 * rows makes the first of them as high as itself.
 *
 * @returns The functions that take it back, for the next layout.
 */
export function divideTables(body: HTMLElement, view: Window): readonly (() => void)[] {
  // All is measured before the first change, or the browser would lay out everything anew for each table.
  return findUndivided(body, view)
    .flatMap((table) => listParts(table, view))
    .map(openPart);
}

function findUndivided(body: HTMLElement, view: Window): readonly StyledElement[] {
  const { clientHeight: pageHeight } = body.ownerDocument.documentElement;
  return [...body.querySelectorAll<StyledElement>("*")].filter(
    (element) =>
      // Each table once, whatever the book does to keep it a table: whoever calls this goes on until nothing is found.
      !element.hasAttribute(PART) &&
      // What is divided has a box on each page, and none of them is higher than that. More than one box says nothing: Firefox
      // counts one for the caption too.
      [...element.getClientRects()].some(({ height }) => height > pageHeight) &&
      view.getComputedStyle(element).display === "table",
  );
}

/** Lists a table and its parts, but not what stands in its cells. */
function listParts(table: StyledElement, view: Window): readonly TablePart[] {
  const parts: TablePart[] = [{ element: table, part: "table" }];
  const { direction } = view.getComputedStyle(table);
  // A list and no recursion: a hostile chapter can be nested very deep.
  const waiting = [...table.children];
  for (let child = waiting.pop(); child !== undefined; child = waiting.pop()) {
    const element = child as StyledElement; // because what stands in a table is HTML
    const { display, direction: ownDirection } = view.getComputedStyle(element);
    if (display === "table-row") {
      // The cells stand in the direction of the table, whatever that of the row is. In another box it is the row's.
      const part = ownDirection === direction ? "row" : "turned-row";
      parts.push({ element, part }, ...listCells(element, direction === "rtl"));
    } else if (display === "table-caption" || display === "table-cell") {
      parts.push({ element, part: "box" }); // a cell that stands in no row gets one of its own
    } else if (display.startsWith("table-")) {
      parts.push({ element, part: "group" });
      waiting.push(...element.children);
    }
  }
  return parts;
}

/** Measures the cells of a row in shares of it, so that it does not matter how much smaller the table was made. */
function listCells(row: StyledElement, isFromRight: boolean): readonly TablePart[] {
  const around = row.getBoundingClientRect();
  const share = (length: number): string => `${((100 * length) / around.width).toFixed(3)}%`;

  let end = 0; // of the cell before, from the beginning of the row
  return [...row.children].flatMap((cell): readonly TablePart[] => {
    const [box] = cell.getClientRects();
    if (box === undefined) return [];
    const start = isFromRight ? around.right - box.right : box.left - around.left;
    const gap = share(start - end); // also where a cell of the row above reaches down into this one
    end = start + box.width;
    const element = cell as StyledElement; // because of the same
    const margins = isFromRight ? `0 ${gap} 0 0` : `0 0 0 ${gap}`;
    return [{ element, part: "cell", column: { width: share(box.width), margins } }];
  });
}

/** Makes a box out of a part, and returns the function that takes it back. */
function openPart({ element, part, column }: TablePart): () => void {
  element.setAttribute(PART, part);
  // A table that stood in a line has a style of ours already, which a sheet cannot overrule.
  const takeBack =
    part === "table" ? applyRemedy({ element, property: "display", value: "block" }) : undefined;
  if (column !== undefined) {
    element.style.setProperty(WIDTH, column.width);
    element.style.setProperty(MARGINS, column.margins);
  }
  return () => {
    element.removeAttribute(PART);
    for (const property of [WIDTH, MARGINS]) element.style.removeProperty(property);
    takeBack?.();
  };
}
