// The styles of a page in columns: what we set for every book, how the dress and a break of ours look, and how the styles of
// the book are fitted. The frame is as wide as all pages together, and that is what a browser takes for the window and for a
// sheet of paper. Its height is that of one page, so `vh` is right as it is. What no style can hold, such as a table of many
// columns, is made smaller in fit-boxes.ts.
import type { PageDress } from "@app/core/contracts";
import { styleOfMarks } from "../marks/index.ts";
import { OPENED_TABLE } from "./divide-tables.ts";
import { fitFamilies, READING_FONT } from "./fit-families.ts";
import { fitLetters, letterMeasures } from "./fit-letters.ts";
import { nameInks, styleOfInks } from "./page-inks.ts";

/** The width of one page of the window, set on the root of the frame before each layout. */
export const PAGE_WIDTH = "--page-width";

/** The room of one page for lines one below the other, set there too: its height, or its width in a text from top to bottom. */
export const PAGE_LENGTH = "--page-length";

/**
 * How high the window is, set only on a roll (roll/roll-piece.ts): there the frame is as high as all its text, and a book that asks
 * for the height of the window means another one.
 */
export const WINDOW_HEIGHT = "--window-height";

/** The element with which a page begins. Where a second one follows, a whole column stays empty. */
export const PAGE_BREAK = "page-break";
/** The attribute of a block with which a page begins. */
export const BEGINS_PAGE = "data-begins-page";

/** As wide as there is room, less the margins of the box itself. No calculation may hold it, so `min()` takes `100%`. */
const WIDEST = "var(--widest)";
/** The most that a picture has of the height of a page. The copied engine sets it before each layout (`height-of-a-picture`). */
export const PICTURE_HEIGHT_NAME = "--picture-height";
const PICTURE_HEIGHT = `var(${PICTURE_HEIGHT_NAME})`;

/**
 * How a break of ours looks to the browser. Its lengths are those of one page: `vh` is the height of the frame, however many
 * pages it holds. Do not try a tall `padding-top` for the empty column: on a table it makes Chromium 158 lay out columns
 * without end, until the memory is full. And no `break-after`: when a paragraph with a margin fills its page, the element
 * lands on the next one, and that would stay empty too.
 *
 * Firefox 162 knows no forced break between columns. There a margin as long as the page leaves no room for what stands behind
 * it, and what is left of a margin is dropped at the top of a page. It stands above the element and not below it: with the
 * margin below, Firefox takes the whole paragraph around the break to the next page, and the lines before the break are left
 * alone on one.
 */
const BREAKS = `${PAGE_BREAK} {
    display: block !important;
    height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    border: 0 !important;
    break-before: column !important;
  }
  ${PAGE_BREAK} + ${PAGE_BREAK} { height: 100vh !important; break-before: auto !important; }
  [${BEGINS_PAGE}] { break-before: column !important; margin-block-start: 0 !important; }
  @supports not (break-before: column) {
    ${PAGE_BREAK}:not(${PAGE_BREAK} + ${PAGE_BREAK}), [${BEGINS_PAGE}] { margin-block-start: var(${PAGE_LENGTH}) !important; }
  }`;

/** A break on a roll: some space, where a book in pages would begin a new one. */
const BREAKS_ON_ROLL = `${PAGE_BREAK} { display: block !important; height: 3em !important; margin: 0 !important; }
  ${PAGE_BREAK} + ${PAGE_BREAK} { height: 0 !important; }`;

/** Ours that yield to the book, and ours that do not. */
const OUR_STYLES: readonly [before: string, after: string] = [
  // A browser takes the last of these that it knows; `-moz-available` is the word of Firefox. For a picture in a table
  // fit-boxes.ts goes back to `100%`, and WebKit 26 gets it for all of them: held by its own word, a picture gets narrower there
  // and stays as high as it was.
  // The browser divides words by the language of the page, where it knows how; in a heading or a line of code nobody wants it.
  // `:where` weighs nothing, so whatever the book says wins. The other side of a picture follows from its shape
  // (`aspect-ratio`, near-pictures.ts), also when it is made narrower.
  `:root { --widest: 100%; }
  @supports (max-width: -webkit-fill-available) { :root { --widest: -webkit-fill-available; } img, svg { --widest: 100%; } }
  @supports (max-width: -moz-available) { :root { --widest: -moz-available; } }
  @supports (max-width: stretch) { :root, img, svg { --widest: stretch; } }
  :where(img[width][height]) { height: auto; }
  :where(body *) { max-width: ${WIDEST}; }
  :where(html) { hyphens: auto; }
  :where(h1, h2, h3, h4, h5, h6, pre, code, kbd, samp) { hyphens: manual; }
  :where(h1, h2, h3) { text-wrap-style: balance; }
  :where(img, svg) { max-height: ${PICTURE_HEIGHT}; }`,
  // A box that scrolls or hides what is too much for it is never divided between two pages: the end of a long one would be
  // seen on none. A box that is wider than the page would reach into the next one. And a part of a table that holds more than
  // the height it is given never ends (cleaning/page-limits.ts).
  // And a style that changes slowly would be measured on its way, and be another one when the page is read.
  `* { transition: none !important; }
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
  ${OPENED_TABLE}`,
];

/**
 * Returns all styles of a page that are not of the book: those that yield to it, and those that do not.
 *
 * @remarks
 * The files of the font come into the frame by themselves (page-fonts.ts). The margins are the engine's own (page-margins.ts), and whether
 * the styles of the book are used is decided where a piece is put into its frame (prepare-chapter.ts).
 */
export function styleOfPages(dress: PageDress): readonly [before: string, after: string] {
  const { font, size, lineSpacing, flow } = dress;
  const [before, after] = OUR_STYLES;
  const [inks, papers] = styleOfInks(dress);
  // Escaped, a name with spaces or quotes is still one name, and "serif" is still the font of the device. That one follows
  // also for the letters that a font does not have.
  const letters = `html {
    ${READING_FONT}: ${CSS.escape(font.name)}, serif;
    font: ${String(size)}px/${String(lineSpacing)} var(${READING_FONT});
    ${letterMeasures(lineSpacing)}
  }
  :where(font[size]) { font-size: inherit; }
  :where(font[face]) { font-family: inherit; }`;
  // `none` and not `manual`: a book that has marked where its words may be divided would divide them all the same.
  const whole =
    dress.usesHyphens === false ? "html, body, body * { hyphens: none !important; }\n" : "";
  return [
    `${letters}\n${inks}\n${before}`,
    // In a layer, because there our `!important` wins over that of the book, however much its rule weighs. The size on the root
    // is the reader's: every size of the book is a share of it (fit-letters.ts).
    `@layer ours {\nhtml { font-size: ${String(size)}px !important; }\n${whole}${papers}\n${after}\n${flow === "roll" ? BREAKS_ON_ROLL : BREAKS}\n}\n${styleOfMarks(dress.markColours)}`,
  ];
}

const WIDTH = `var(${PAGE_WIDTH})`;
const HEIGHT = `var(${WINDOW_HEIGHT}, 100vh)`;
/**
 * The units that measure the window, and what they mean on a page whose lines run across. Those of the height first: what stands for
 * the others holds one of them.
 */
const UNITS = {
  vh: HEIGHT,
  vb: HEIGHT,
  vw: WIDTH,
  vi: WIDTH,
  vmin: `min(${WIDTH}, ${HEIGHT})`,
  vmax: `max(${WIDTH}, ${HEIGHT})`,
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

/** Fits a style of the book, as clean-styles.ts gives it, to pages that are columns, and lets it follow the dress. */
export function fitStyle(style: string): string {
  const fitted = style
    .replace(OWN_LIMIT, (_, side: string, limit: string) => `max-${side}: ${fitLimit(side, limit)}`)
    .replace(
      PAPER_BREAK,
      (_, property: string, avoid = "") => `${property}: ${String(avoid)}column`,
    );
  const inPages = LENGTHS.reduce(
    (text, { found, fitted: length }) => text.replace(found, length),
    fitted,
  );
  return nameInks(fitFamilies(fitLetters(inPages)));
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
