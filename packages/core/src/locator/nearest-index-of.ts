// Where some words stand in a text, when they may stand there more than once.

/** Returns where `words` begin nearest to `index`, the later one when two are as near, or `undefined` when they are nowhere. */
export function nearestIndexOf(text: string, words: string, index: number): number | undefined {
  const later = text.indexOf(words, index);
  const earlier = text.lastIndexOf(words, index);
  if (later === -1 && earlier === -1) return undefined;
  if (later === -1 || earlier === -1) return Math.max(later, earlier);
  return later - index <= index - earlier ? later : earlier;
}
