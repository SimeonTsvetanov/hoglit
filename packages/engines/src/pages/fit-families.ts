// Which font a text of the book has. The whole rule:
// - Without the book's own style every text has the font of the reader (prepare-chapter.ts leaves the styles of the book out).
// - With it, a font that the book names comes first, as far as the device has it. The files of fonts in a book are not used
//   (cleaning/clean-styles.ts), so such a name leads to the font of the reader.
// - "serif" names no font, only "the usual one", and so do "Times" and "Times New Roman", which programs write by themselves.
//   Each of them is the font of the reader, and so is the end of a list that has no such word.
// - "sans-serif", "monospace" and the other words of that kind stay: the book tells one text from another by them.
// - The old `<font face="…">` counts as nothing (page-styles.ts).

/** Holds the font of the reader and what follows it in the list. Set on the root by page-styles.ts. */
export const READING_FONT = "--reading-font";
const OURS = `var(${READING_FONT})`;

/** The declarations that name a font, and not a condition of a `@media`. */
const ABOUT_FONTS = /(?<=^|[{;]\s*)(font-family|font): ([^;}!]+?)(?=\s*(?:[;}!]|$))/g;
/** These say "as around it". */
const AS_AROUND = /^(?:inherit|unset)$/i;
/** These go back to the font of the browser. */
const OF_THE_BROWSER = /^(?:initial|revert|revert-layer)$/i;
/** What stands for the usual font. In the short form a size stands before it: `font: 12px serif`. */
const USUAL = /(?<=^|[\s,])(?:serif|"Times New Roman"|Times New Roman|Times)(?=\s*(?:,|$))/g;
/** A list that ends so never comes to the font of the browser. */
const ENDS_ITSELF =
  /(?:^|[\s,])(?:sans-serif|monospace|cursive|fantasy|system-ui|math|emoji|fangsong|ui-[\w-]+)$/;

/** Lets the font of the reader stand wherever a style of the book names none of its own. */
export function fitFamilies(style: string): string {
  return style.replace(ABOUT_FONTS, (whole, property: string, value: string) => {
    if (AS_AROUND.test(value)) return whole;
    if (OF_THE_BROWSER.test(value)) return property === "font" ? whole : `${property}: ${OURS}`;
    // A single word in the short form is a font of the device, such as `menu`: it has no list.
    if (property === "font" && !/\s/.test(value)) return whole;
    const fitted = value.replace(USUAL, OURS);
    const isClosed = fitted.endsWith(OURS) || ENDS_ITSELF.test(fitted);
    return `${property}: ${isClosed ? fitted : `${fitted}, ${OURS}`}`;
  });
}
