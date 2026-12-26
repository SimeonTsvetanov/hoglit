// How much text lies before a place, and so between two places, worked out from the outline alone. The file is not needed.
import type { Locator, Outline, TextPoint } from "../contracts/index.ts";

/** A length of text. Characters say how far along something is, words how long it takes to read. */
export interface TextLength {
  /** Counted by the `countingRule` of the outline. */
  readonly characters: number;
  readonly words: number;
}

/**
 * Returns the length of every chapter, as everything here counts them. A book without a letter, such as a comic, has a page in the place of
 * each chapter: every one is then as long as the others, and takes no time that anybody could know.
 */
export function lengthsOf({ chapters }: Outline): readonly TextLength[] {
  const hasText = chapters.some(({ characters }) => characters > 0);
  return hasText ? chapters : chapters.map(() => ({ characters: 1, words: 0 }));
}

/** Finds the letter of a place in the outline. `undefined` when the outline has no such chapter: they do not belong together. */
export function pointOf(outline: Outline, place: Locator): TextPoint | undefined {
  const { chapter, charactersBefore, countingRule, progress } = place;
  const length = outline.chapters[chapter]?.characters;
  if (length === undefined) return undefined;
  // Characters that another rule has counted are not the characters of this outline; the share of the chapter still holds.
  const counted =
    countingRule === outline.countingRule ? charactersBefore : Math.round(progress * length);
  return { chapter, charactersBefore: counted };
}

/**
 * Returns the length of the text before a letter, from the beginning of the book.
 *
 * Inside a chapter the words are spread evenly over its characters, because the outline knows only their sum. A letter past
 * the end of its chapter, as a damaged count can name it, is taken for the end.
 */
export function measureBefore(outline: Outline, point: TextPoint): TextLength {
  const chapters = lengthsOf(outline);
  const { characters = 0, words = 0 } = chapters[point.chapter] ?? {};
  const charactersBefore = Math.min(point.charactersBefore, characters);
  const share = characters === 0 ? 0 : charactersBefore / characters;
  return chapters
    .slice(0, point.chapter)
    .reduce(addLengths, { characters: charactersBefore, words: Math.round(words * share) });
}

/** Returns the length of the whole text. */
export function measureBook(outline: Outline): TextLength {
  return lengthsOf(outline).reduce(addLengths, { characters: 0, words: 0 });
}

function addLengths(a: TextLength, b: TextLength): TextLength {
  return { characters: a.characters + b.characters, words: a.words + b.words };
}

/** Returns the length of the text between two points that were measured. Never negative. */
export function lengthBetween(before: TextLength, after: TextLength): TextLength {
  return {
    characters: Math.max(0, after.characters - before.characters),
    words: Math.max(0, after.words - before.words),
  };
}

/** Returns how many words stand between two places. None when the second lies before the first, or when nobody can know. */
export function countWordsBetween(
  outline: Outline | undefined,
  from: Locator,
  to: Locator,
): number {
  if (outline === undefined) return 0;
  const start = pointOf(outline, from);
  const end = pointOf(outline, to);
  if (start === undefined || end === undefined) return 0;
  return lengthBetween(measureBefore(outline, start), measureBefore(outline, end)).words;
}
