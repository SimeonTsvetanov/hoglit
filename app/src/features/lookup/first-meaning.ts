// The first meaning of a word as one short line, for the list My words and for its file.
import type { Meaning } from "@app/engines/dictionary";

/** So much of it fits into two lines on a phone. */
const LONGEST = 140;

/** Returns the first words that explain something: no heading, no sound, no number in front. */
export function firstMeaning(meanings: readonly Meaning[]): string | undefined {
  for (const { lines } of meanings) {
    for (const line of lines) {
      const plain = line
        .filter(({ tone }) => tone === "plain")
        .map(({ text }) => text)
        .join("")
        .replace(/^\s*(?:\d+[.)]|•)\s*/, "")
        .trim();
      if (/\p{L}{2}/u.test(plain)) return cut(plain);
    }
  }
  return undefined;
}

function cut(text: string): string {
  if (text.length <= LONGEST) return text;
  const gap = text.lastIndexOf(" ", LONGEST);
  return `${text.slice(0, gap === -1 ? LONGEST : gap)}…`;
}
