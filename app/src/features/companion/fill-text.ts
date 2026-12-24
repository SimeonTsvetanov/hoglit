// A text of a word file with something of this moment in it.

/**
 * Writes values into a text where it has their names in braces. A name can hold anything, so what was written in is not
 * searched again.
 *
 * TODO(W1-33): `shell.words` does it from then on, and this goes. `feature.library` has the same few lines.
 *
 * @example
 * fillText(say("growth.level"), { level: "7" }); // "Level 7"
 */
export function fillText(text: string, values: Readonly<Record<string, string>>): string {
  return text.replaceAll(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder);
}
