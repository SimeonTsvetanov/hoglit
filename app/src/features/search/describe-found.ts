// A found place as a reader sees it: the words with a little of what stands around them, and the chapter.
import type { ChapterText, Locator, Outline } from "@app/core/contracts";
import { writeLocator } from "@app/core/locator";
import { findEntryAt } from "@app/core/sessions";
import { countedText } from "@app/core/text";
import type { Found } from "./book-search.ts";

/** One line of the list. */
export interface FoundLine {
  readonly id: string;
  readonly from: Locator;
  readonly to: Locator;
  /** The text on both sides, only of the same paragraph. */
  readonly before: string;
  readonly words: string;
  readonly after: string;
  /** The entry of the contents in which it stands, by its index, and nothing before the first one. */
  readonly entry: number | undefined;
}

/** How many letters are shown on each side at most: together about three lines on a phone. */
const SHOWN_BEFORE = 45;
const SHOWN_AFTER = 75;

/** Describes a place that was found in a chapter. */
export function describeFound(
  { chapter, from, to }: Found,
  { text, lines }: ChapterText,
  outline: Outline,
): FoundLine {
  const start = lines.findLast((line) => line <= from) ?? 0;
  const end = lines.find((line) => line >= to) ?? text.length;
  const place = writeLocator(text, { chapter, offset: from });
  return {
    id: `${String(chapter)}-${String(from)}`,
    from: place,
    to: writeLocator(text, { chapter, offset: to }),
    before: cutBefore(tidy(text.slice(start, from)).trimStart()),
    words: tidy(text.slice(from, to)),
    after: cutBehind(tidy(text.slice(to, end)).trimEnd()),
    entry: findEntryAt(outline, place),
  };
}

const tidy = (text: string): string => countedText(text).replace(/\s+/g, " ");

/** Keeps the end of a text, from the beginning of a word on. */
function cutBefore(text: string): string {
  if (text.length <= SHOWN_BEFORE) return text;
  const kept = text.slice(-SHOWN_BEFORE);
  return `…${kept.slice(kept.indexOf(" ") + 1)}`;
}

/** Keeps the beginning of a text, up to the end of a word. */
function cutBehind(text: string): string {
  if (text.length <= SHOWN_AFTER) return text;
  const kept = text.slice(0, SHOWN_AFTER);
  const end = kept.lastIndexOf(" ");
  return `${end === -1 ? kept : kept.slice(0, end)}…`;
}
