// Where the chapters of an old book begin. Its text is one long page, in which a mark ends each printed page that has to end early:
// in front of a chapter, and also behind a picture.

/** A part of the text, from its first byte to behind its last one. */
export interface TextPart {
  readonly from: number;
  readonly to: number;
}

const PAGE_BREAK = /<\s*(?:mbp:)?pagebreak\b[^>]*>/gi;
const HEADING = /<h[1-3]\b/gi;
/** A part of more bytes is cut at its headings too: every page of it would have to wait for the whole part. */
const LONG_PART = 200_000;
/** What a reader sees although it is no text. */
const SEEN = /<(?:img|hr|table|svg)\b/i;

/**
 * Cuts a text into chapters. A part in which nothing can be seen goes along with the next one.
 *
 * @param characters - The text with one character for each byte.
 */
export function cutOldText(characters: string): readonly TextPart[] {
  const breaks = [0, ...placesOf(PAGE_BREAK, characters, { from: 0, to: characters.length })];
  const begins = breaks.flatMap((from, index) => {
    const to = breaks[index + 1] ?? characters.length;
    return to - from > LONG_PART ? [from, ...placesOf(HEADING, characters, { from, to })] : [from];
  });
  const parts: TextPart[] = [];
  let from = 0;
  for (const [index] of begins.entries()) {
    const to = begins[index + 1] ?? characters.length;
    if (!isSeen(characters.slice(from, to))) continue;
    parts.push({ from, to });
    from = to;
  }
  return parts;
}

function placesOf(mark: RegExp, characters: string, { from, to }: TextPart): number[] {
  return [...characters.slice(from, to).matchAll(mark)].map(({ index }) => from + index);
}

const isSeen = (part: string): boolean =>
  SEEN.test(part) ||
  part
    .replace(/^[^]*<body\b[^>]*>/i, "")
    .replaceAll(/<[^>]*>|&nbsp;/g, "")
    .trim() !== "";
