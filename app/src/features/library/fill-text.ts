// A text of a word file with something of this moment in it.

/**
 * Writes values into a text where it has their names in braces. A name of a file can hold anything, so what was written in is
 * not searched again.
 *
 * TODO(W1-33): `shell.words` writes numbers and plurals from then on, and this goes.
 *
 * @example
 * fillText(say("import.progress"), { number: "3", count: "20", name: "walden.epub" }); // "3 of 20: walden.epub"
 */
export function fillText(text: string, values: Readonly<Record<string, string>>): string {
  return text.replaceAll(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder);
}
