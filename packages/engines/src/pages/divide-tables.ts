// Lets a browser divide a table that is higher than a page. Chromium and WebKit divide one between two pages, Firefox 162
// does not: without this file the reader would see the first page of a long table and none of the rest. No style tells
// beforehand what a browser can do, so what it has laid out is looked at.
import type { StyledElement } from "./cleaning/clean-chapter.ts";
import { applyRemedy, type Remedy } from "./remedy.ts";

/** What an element becomes in a table that has been opened. The styles below speak of it. */
type Part = "table" | "box" | "group" | "row" | "cell";

/** One element of such a table. */
interface TablePart {
  readonly element: StyledElement;
  readonly part: Part;
  /** What this one needs beside the styles of its part. */
  readonly remedies: readonly Remedy[];
}

/** Of the book itself there is no such attribute left: the cleaning takes it out. */
const PART = "data-part";

/**
 * The styles of an opened table, for the layer of ours. The parts of a table have no margins, no padding and no width of their
 * own, whatever the book says, and a height is only the least that they have. For another box all of that would count.
 */
export const OPENED_TABLE = `
  [${PART}] { display: block !important; height: auto !important; min-height: 0 !important; }
  [${PART}=group], [${PART}=row] { margin: 0 !important; padding: 0 !important; width: auto !important; }
  [${PART}=row] { display: flex !important; }
  [${PART}=cell] { margin: 0 !important; max-width: none !important; flex: none !important; }`;

/**
 * Opens each table that reaches below its page: each row becomes a box of its own, with its cells side by side, as wide as
 * they were. What is lost is the space between two rows, and a cell that reaches over several rows makes the first of them as
 * high as itself.
 *
 * Call it until it finds nothing: only then a table in one that was opened is as high as it will be, and rows in a part without
 * a box (`display: contents`) stand in no table any more and count as one.
 *
 * @returns The functions that take it back, for the next layout.
 */
export function divideTables(body: HTMLElement, view: Window): readonly (() => void)[] {
  const tables = findUndivided(body, view);
  // All is measured before the first change, or the browser would lay out everything anew for each table.
  const parts = tables.flatMap((table) => listParts(table, view));
  // Its width too: as a box of its own a table would be as wide as the page.
  const widths = tables.map((element): Remedy => ({
    element,
    property: "width",
    value: view.getComputedStyle(element).width,
  }));
  return [...parts.map(openPart), ...widths.map(applyRemedy)];
}

/**
 * Finds what reaches below its page. It need not be a `<table>`: around a row, or a cell, that stands in none the browser
 * makes one that no element stands for.
 */
function findUndivided(body: HTMLElement, view: Window): readonly StyledElement[] {
  const { clientHeight: pageHeight } = body.ownerDocument.documentElement;
  const found: StyledElement[] = [];
  for (const element of body.querySelectorAll<StyledElement>("*")) {
    // A part goes with its table. In the order of the text only the last one that was found can be around this one.
    if (found.at(-1)?.contains(element) === true) continue;
    // Each only once, so that whoever goes on until nothing is found comes to an end, whatever a browser makes of our styles.
    if (element.hasAttribute(PART)) continue;
    // What is divided has a box on each page, and each ends there. A pixel more is the rounding of the browser.
    const isCutOff = [...element.getClientRects()].some(({ bottom }) => bottom > pageHeight + 1);
    if (isCutOff && view.getComputedStyle(element).display.startsWith("table")) found.push(element);
  }
  return found;
}

/** Lists a table and its parts, but not what stands in its cells. */
function listParts(table: StyledElement, view: Window): readonly TablePart[] {
  const parts: TablePart[] = [];
  // A list and no recursion: a hostile chapter can be nested very deep.
  const waiting: Element[] = [table];
  for (let next = waiting.pop(); next !== undefined; next = waiting.pop()) {
    const element = next as StyledElement; // because what stands in a table is HTML
    const { display } = view.getComputedStyle(element);
    if (display === "table-caption" || display === "table-cell") {
      parts.push({ element, part: "box", remedies: [] }); // a cell that stands in no row gets one of its own
    } else if (display === "table-row" && hasCells(element, view)) {
      parts.push({ element, part: "row", remedies: [] }, ...listCells(element, view));
    } else if (display.startsWith("table-")) {
      parts.push({ element, part: "group", remedies: [] });
      waiting.push(...element.children);
    } else if (element === table) {
      // One that stood in a line has a style of ours already, which a sheet cannot overrule.
      const remedies: readonly Remedy[] = [{ element, property: "display", value: "block" }];
      parts.push({ element, part: "table", remedies });
      waiting.push(...element.children);
    }
  }
  return parts;
}

/** Tells whether a row has cells. In one without any stands plain text, which is not to be torn into columns. */
function hasCells(row: Element, view: Window): boolean {
  return [...row.children].some((one) => view.getComputedStyle(one).display === "table-cell");
}

/**
 * Measures the cells of a row. In lengths of the row itself: what the browser tells of its boxes is smaller when the table was
 * made smaller.
 */
function listCells(row: StyledElement, view: Window): readonly TablePart[] {
  const around = row.getBoundingClientRect();
  const { direction, width: ownWidth } = view.getComputedStyle(row);
  const isFromRight = direction === "rtl";
  const scale = Number.parseFloat(ownWidth) / around.width;

  let end = 0; // of the cell before, from the beginning of the row
  return [...row.children].flatMap((cell): readonly TablePart[] => {
    const element = cell as StyledElement; // because what stands in a row is HTML
    const [box] = element.getClientRects();
    if (box === undefined) return [];
    const { width } = view.getComputedStyle(element);
    const overlap = measureOverlap(element, view);
    const start = scale * (isFromRight ? around.right - box.right : box.left - around.left);
    // More than nothing where a cell of the row above reaches down into this one. Less than nothing where the text of the row
    // runs against the table: the cells stand in the direction of the table all the same.
    const gap = start - end;
    end = start + scale * box.width + overlap;
    const remedies: readonly Remedy[] = [
      // As the browser writes it: a hair less, and the last word of the cell would go into a line of its own.
      { element, property: "width", value: `calc(${width} + ${String(overlap)}px)` },
      {
        element,
        property: isFromRight ? "margin-right" : "margin-left",
        value: `${gap.toFixed(3)}px`,
      },
    ];
    return [{ element, part: "cell", remedies }];
  });
}

/** Returns how much of its borders a cell shares with the cells beside it. As a box of its own it has to hold them whole. */
function measureOverlap(cell: Element, view: Window): number {
  const { borderCollapse, borderLeftWidth, borderRightWidth } = view.getComputedStyle(cell);
  if (borderCollapse !== "collapse") return 0;
  return (Number.parseFloat(borderLeftWidth) + Number.parseFloat(borderRightWidth)) / 2;
}

/** Makes a box out of a part, and returns the function that takes it back. */
function openPart({ element, part, remedies }: TablePart): () => void {
  element.setAttribute(PART, part);
  const takeBack = remedies.map(applyRemedy);
  return () => {
    element.removeAttribute(PART);
    for (const undo of takeBack) undo();
  };
}
