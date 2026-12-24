// The styles of a page in columns: what we set for every book, and how the styles of the book are fitted. The frame is as
// wide as all pages together, and that is what a browser takes for the window and for a sheet of paper. Its height is that of
// one page, so `vh` is right as it is. What no style can hold, such as a table of many columns, is made smaller in fit-boxes.ts.
import { OPENED_TABLE } from "./divide-tables.ts";

/** The width of one page of the window, set on the root of the frame before each layout. */
export const PAGE_WIDTH = "--page-width";

/** As wide as there is room, less the margins of the box itself. No calculation may hold it, so `min()` takes `100%`. */
const WIDEST = "var(--widest)";
/** The most that a picture has of the height of a page. The copied engine sets it before each layout (`height-of-a-picture`). */
const PICTURE_HEIGHT = "var(--picture-height)";

/** Ours that yield to the book, and ours that do not. */
export const OUR_STYLES: readonly [before: string, after: string] = [
  // A browser takes the last of these that it knows; `-moz-available` is the word of Firefox. For a picture in a table
  // fit-boxes.ts goes back to `100%`, and WebKit 26 gets it for all of them: held by its own word, a picture gets narrower there
  // and stays as high as it was.
  // `:where` weighs nothing, so whatever the book says wins. The other side of a picture follows from its shape
  // (`aspect-ratio`, near-pictures.ts), also when it is made narrower.
  `:root { --widest: 100%; }
  @supports (max-width: -webkit-fill-available) { :root { --widest: -webkit-fill-available; } img, svg { --widest: 100%; } }
  @supports (max-width: -moz-available) { :root { --widest: -moz-available; } }
  @supports (max-width: stretch) { :root, img, svg { --widest: stretch; } }
  :where(img[width][height]) { height: auto; }
  :where(body *) { max-width: ${WIDEST}; }
  :where(img, svg) { max-height: ${PICTURE_HEIGHT}; }`,
  // A box that scrolls or hides what is too much for it is never divided between two pages: the end of a long one would be
  // seen on none. A box that is wider than the page would reach into the next one. And a part of a table that holds more than
  // the height it is given never ends (cleaning/page-limits.ts).
  // In a layer, because there our `!important` wins over that of the book, however much its rule weighs.
  `@layer ours {
  body { width: auto !important; }
  body, body * { min-width: 0 !important; }
  body *:not(img, svg, svg *), body {
    max-height: none !important;
    overflow: visible !important;
  }
  body * {
    box-sizing: border-box !important;
    text-wrap-mode: wrap !important;
  }
  pre { height: auto !important; white-space: pre-wrap !important; }
  pre, td, th { overflow-wrap: anywhere !important; }
  thead, tbody, tfoot { height: auto !important; min-height: 0 !important; }
  ${OPENED_TABLE}
  }`,
];

const WIDTH = `var(${PAGE_WIDTH})`;
/** The units that measure the window by its width, and what they mean on a page whose lines run across. */
const UNITS = {
  vw: WIDTH,
  vi: WIDTH,
  vmin: `min(${WIDTH}, 100vh)`,
  vmax: `max(${WIDTH}, 100vh)`,
};
/** Finds the lengths in each unit. Only a number stands before it, so `.w3vw` is no such length. */
const LENGTHS = Object.entries(UNITS).map(([unit, whole]) => ({
  found: new RegExp(String.raw`(?<![\w.-])([-+]?\d*\.?\d+)[sld]?${unit}\b`, "gi"),
  fitted: `calc($1 * ${whole} / 100)`,
}));
/** A break between two sheets of paper. The browser writes the old `page-break-before: always` so too. */
const PAPER_BREAK = /\b(break-(?:before|after|inside)): (avoid-)?page\b/g;
/** The most that the book gives a box, in a declaration and not in the condition of a `@media`. */
const OWN_LIMIT =
  /(?<=^|[{;]\s*)max-(width|inline-size|height|block-size): ([^;}!]+?)(?=\s*(?:[;}!]|$))/g;

/** Fits a style of the book, as clean-styles.ts gives it, to pages that are columns. */
export function fitStyle(style: string): string {
  const fitted = style
    .replace(OWN_LIMIT, (_, side: string, limit: string) => `max-${side}: ${fitLimit(side, limit)}`)
    .replace(
      PAPER_BREAK,
      (_, property: string, avoid = "") => `${property}: ${String(avoid)}column`,
    );
  return LENGTHS.reduce((text, { found, fitted: length }) => text.replace(found, length), fitted);
}

/** Keeps the limit of the book where it is narrower than ours. A word such as `none` asks for more than a page has. */
function fitLimit(side: string, limit: string): string {
  const isLength = /\d/.test(limit);
  if (side === "width" || side === "inline-size") {
    return isLength && limit !== "100%" ? `min(${limit}, 100%)` : WIDEST;
  }
  // A share of a height that nobody has given is no limit, also not inside `min()`.
  return isLength && !limit.includes("%") ? `min(${limit}, ${PICTURE_HEIGHT})` : PICTURE_HEIGHT;
}
