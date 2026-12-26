// Cuts a book into chapters. An FB2 names none: it has sections in sections, and a "part" can hold the half of a book, as the smallest
// can be a few lines between two stars.
//
// The numbers of the chapters are in the records of every reader. Whoever cuts in another way moves the places in their books.
import type { Section, Span } from "./find-sections.ts";

/** A section with sections in it becomes several chapters when it has more bytes than this: some fifty pages. */
const LONG_SECTION = 100_000;
/** Sections deeper than this stay in one chapter, however long. */
const MOST_DEPTH = 5;
/** The names of the bodies in which the notes stand. */
const NOTES = /\bname\s*=\s*["'](?:foot|end)?(?:notes?|comments?)["']/i;

/** What stands on pages of its own. It goes to the beginning of the next chapter, so no text between two sections is lost. */
export interface Chapter extends Span {
  /** How many sections are around its first one. */
  readonly depth: number;
  /** The number of the first section that begins in it. */
  readonly firstSection: number;
  /** Whether it holds the notes, each a section of its own. */
  readonly isNotes: boolean;
}

/** Says whether a body holds notes. */
export function holdsNotes(body: Section): boolean {
  return NOTES.test(body.attributes);
}

/** Cuts all bodies. What stands before the first section of one is a chapter too, unless it is empty. */
export function cutChapters(bodies: readonly Section[], characters: string): readonly Chapter[] {
  return bodies.flatMap((body) => {
    const isNotes = holdsNotes(body);
    const starts = isNotes ? [body] : [body, ...body.sections.flatMap(cutSection)];
    const chapters = starts.map(({ from, depth, number }, index) => ({
      from,
      to: starts[index + 1]?.from ?? body.to,
      depth,
      firstSection: number,
      isNotes,
    }));
    return joinEmpty(chapters, characters);
  });
}

/** Returns the sections with which chapters begin: this one, and those in it when it is long. */
function cutSection(section: Section): readonly Section[] {
  const isLong = section.to - section.from > LONG_SECTION && section.depth < MOST_DEPTH;
  return isLong ? [section, ...section.sections.flatMap(cutSection)] : [section];
}

/** Puts a chapter in which nothing can be seen, such as a part without a title, to the beginning of the next one. */
function joinEmpty(chapters: readonly Chapter[], characters: string): readonly Chapter[] {
  const joined: Chapter[] = [];
  let empty: Chapter | undefined;
  for (const chapter of chapters) {
    const { depth, from, firstSection } = empty ?? chapter;
    const whole = { ...chapter, depth, from, firstSection };
    empty = isEmpty(whole, characters) ? whole : undefined;
    if (empty === undefined) joined.push(whole);
  }
  return joined;
}

/** So many tags without a text or a picture has no honest chapter; so a long one need not be looked through. */
const LONGEST_EMPTY = 5000;

function isEmpty({ from, to }: Span, characters: string): boolean {
  if (to - from > LONGEST_EMPTY) return false;
  const shown = characters.slice(from, to).replaceAll(/<(?!(?:[\w-]+:)?image\b)[^>]*>/g, "");
  return shown.trim() === "";
}
