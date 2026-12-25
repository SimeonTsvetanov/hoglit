// The marks of the sentence that is said: one that is seen, and small ones that nobody sees and that tell how much of the
// sentence stands on the open page.
import type { ChapterText, Locator, PageMark } from "@app/core/contracts";
import { writeLocator } from "@app/core/locator";
import type { SpokenSentence } from "@app/engines/speech";

/** Who lays these marks on the page. */
export const OWNER = "feature.readaloud";

/** About so many letters lie between two of the small marks: less than a line on a phone. */
const STEP = 25;

const POINT = "aloud-point-";

/** Returns the place of a sentence. */
export function placeOf({ text }: ChapterText, { chapter, from }: SpokenSentence): Locator {
  return writeLocator(text, { chapter, offset: from });
}

/** Returns the offsets at which a sentence is looked for on the page: its first letter, some words in it, and its last letter. */
function pointsOf({ text }: ChapterText, { from, to }: SpokenSentence): readonly number[] {
  const points = [from];
  for (let at = from + STEP; at < to - 1; at += STEP) {
    const word = text.indexOf(" ", at) + 1;
    if (word === 0 || word >= to - 1) break;
    points.push(word);
    at = word;
  }
  return to - 1 > from ? [...points, to - 1] : points;
}

/** Returns the marks of a sentence, for `OpenBook.mark`. */
export function marksOf(text: ChapterText, sentence: SpokenSentence): readonly PageMark[] {
  const at = (offset: number): Locator =>
    writeLocator(text.text, { chapter: sentence.chapter, offset });
  const spoken = {
    id: "aloud-spoken",
    tone: "spoken",
    from: at(sentence.from),
    to: at(sentence.to),
    isOnlySeen: true,
  };
  const points = pointsOf(text, sentence).map((offset, index) => {
    const place = at(offset);
    return { id: `${POINT}${String(index)}`, from: place, to: place };
  });
  return [spoken, ...points];
}

/** How much of a sentence stands on the open page. */
export interface SeenPart {
  readonly hasStart: boolean;
  /** Whether any letter of it is there. */
  readonly hasAny: boolean;
  /** The share of the sentence, 0 to 1, after which it goes on on the next page. Missing when its end is on this one. */
  readonly leavesAt: number | undefined;
}

/** Tells how much of a sentence stands on the page, from the marks that are seen there. */
export function findSeenPart(
  text: ChapterText,
  sentence: SpokenSentence,
  seenMarks: readonly string[],
): SeenPart {
  const points = pointsOf(text, sentence);
  const seen = points.map((_, index) => seenMarks.includes(`${POINT}${String(index)}`));
  const last = seen.lastIndexOf(true);
  const next = points[last + 1];
  const { from, to } = sentence;
  return {
    hasStart: seen[0] === true,
    hasAny: last !== -1,
    leavesAt: last === -1 || next === undefined ? undefined : (next - from) / (to - from),
  };
}
