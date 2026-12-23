// Keeps an emoji whole. It is a pair of characters, two units of UTF-16, and half of one cannot be shown, nor sent as UTF-8.

/** Returns the offset itself, or the one before it when it would cut a pair in two. */
export function startOfPair(text: string, offset: number): number {
  // `codePointAt` gives a number above 0xffff only where both halves stand
  const isInside = offset > 0 && (text.codePointAt(offset - 1) ?? 0) > 0xffff;
  return isInside ? offset - 1 : offset;
}
