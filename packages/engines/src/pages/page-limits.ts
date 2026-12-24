// What the styles of a book may not ask of a page. A browser cuts a chapter into columns, each as high as a page, and adds one
// after the other until everything has its place. A few styles leave something without a place on any page, such as a table
// whose padding is higher than all of them. Chromium then adds pages until the memory of the device is full, and no code of
// ours runs meanwhile that could stop it. Such a book need not be hostile: `<table border="2000">` is enough.
//
// The lists were found by trying: random tables with random styles, each made as small as it can be while it never ends. That
// is no proof, so add what somebody finds later (docs/DECISIONS.md, 2026-12-24, "Pages without an end").

/**
 * They make a page of the book's own inside ours, make every other length bigger than it says, or make a height out of a
 * width. No text needs them.
 */
const NOT_ON_A_PAGE = /^(?:column-(?:count|fill|span|width)|zoom|aspect-ratio)$/;
/** Makes a part of a table out of another element. {@link STYLE_OF_TABLES} could not know it for one. */
const PART_OF_TABLE = /^table-(?:header|footer|row)-group$/;

/**
 * How far these lengths may go, for every element, because no rule says for which one it is. What stands above the first
 * line of a table is its padding, its border and a gap, and together they have to leave room for that line. In `vmin`, so that it
 * holds in both directions.
 */
const LIMITS = [
  { of: /^padding-/, limit: (length: string) => `min(${length}, 40vmin)` },
  { of: /^border-(?!image-).+-width$/, limit: (length: string) => `min(${length}, 10vmin)` },
  // How Chromium and WebKit list `border-spacing`, once for each direction.
  {
    of: /^-webkit-border-(?:horizontal|vertical)-spacing$/,
    limit: (length: string) => `min(${length}, 10vmin)`,
  },
  // Pulled up by a whole page, an empty box in a flexible one gets 66,000 pages.
  { of: /^margin-/, limit: (length: string) => `max(${length}, -40vmin)` },
];

/** Where {@link STYLE_OF_TABLES} has to win. */
const HEIGHT = /^(?:min-|max-)?(?:height|block-size)$/;

/**
 * A style sheet to put behind those of the book. A part of a table with a height of its own never ends when it holds more than
 * that. It is as high as its rows without it.
 */
export const STYLE_OF_TABLES = `thead, tbody, tfoot {
  height: auto !important;
  min-height: 0 !important;
  max-height: none !important;
}`;

/** Changes a block of declarations so that the pages of its chapter come to an end. Ordinary lengths stay what they are. */
export function limitToPages(style: CSSStyleDeclaration): void {
  for (const property of [...style]) {
    const value = style.getPropertyValue(property);
    const isImportant = style.getPropertyPriority(property);
    const isOut = property === "display" ? PART_OF_TABLE.test(value) : NOT_ON_A_PAGE.test(property);
    if (isOut) {
      style.removeProperty(property);
    } else if (HEIGHT.test(property)) {
      style.setProperty(property, value);
    } else if (/\d/.test(value)) {
      // A word such as `auto` or `thin` has no number in it, and is never too long.
      const limited = LIMITS.find(({ of }) => of.test(property))?.limit(value);
      if (limited !== undefined) style.setProperty(property, limited, isImportant);
    }
  }
}
