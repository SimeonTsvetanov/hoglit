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
/**
 * How an element may be laid out. Left out are `flex` and `grid`: a table in such a box often never ends, and what stands in
 * one is still read from its first word to its last without it, only not side by side. Left out are also
 * `table-header-group` and its kind. Such a part never ends when it has a height and holds more than that; page-styles.ts takes the
 * height from the real ones, and could not know one that is made out of another element.
 */
const DISPLAYS =
  /^(?:none|contents|block|flow-root|list-item|ruby(?:-\w+)?|inline(?:-block|-table)?|table(?:-row|-cell|-caption|-column|-column-group)?)$/;

/**
 * How far these lengths may go, for every element, because no rule says for which one it is. What stands above the first
 * line of a table is its padding, its border and a gap, and together they have to leave room for that line. In `vmin`, so that it
 * holds in both directions.
 */
const LIMITS = [
  { of: /^padding-/, limit: "40vmin" },
  { of: /^border-(?!image-).+-width$/, limit: "10vmin" },
  // How Chromium and WebKit list `border-spacing`, once for each direction.
  { of: /^-webkit-border-(?:horizontal|vertical)-spacing$/, limit: "10vmin" },
];

/** Changes a block of declarations so that the pages of its chapter come to an end. Ordinary lengths stay what they are. */
export function limitToPages(style: CSSStyleDeclaration): void {
  for (const property of [...style]) {
    const value = style.getPropertyValue(property);
    const isOut = property === "display" ? !DISPLAYS.test(value) : NOT_ON_A_PAGE.test(property);
    const limit = LIMITS.find(({ of }) => of.test(property))?.limit;
    if (isOut) {
      style.removeProperty(property);
    } else if (limit !== undefined && /\d/.test(value)) {
      // A word such as `thin` has no number in it, and is never too long.
      const isImportant = style.getPropertyPriority(property);
      style.setProperty(property, `min(${value}, ${limit})`, isImportant);
    }
  }
}
