// The words of a page, to compare a book with a text.

const SIGNS: Readonly<Record<string, string>> = { amp: "&", lt: "<", gt: ">" };

/** Returns the text of a page of a book without its markup: one space wherever a tag or a line break stood. */
export function readWords(page: string): string {
  return page
    .slice(page.indexOf("<body"), page.lastIndexOf("</body>"))
    .replaceAll(/<\/?(i|em|span)\b[^>]*>/g, "") // these stand inside a word: `<i>very</i>,`
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll(/&(amp|lt|gt);/g, (whole, name: string) => SIGNS[name] ?? whole)
    .replaceAll(/\s+/g, " ")
    .trim();
}
