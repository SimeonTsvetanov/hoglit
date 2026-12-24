// Counts a whole book once, chapter by chapter, and places its contents in the text on the way.
import type { Outline, Result } from "@app/core/contracts";
import { COUNTING_RULE } from "@app/core/text";
import type { LinkGoal } from "../chapter/link-names.ts";
import { createTextMeter, pointAt, type TextMeasures } from "../chapter/measure-text.ts";
import { type ChapterBook, readChapter } from "../chapter/read-chapter.ts";
import { isDamage } from "../failures.ts";
import type { PackageDocument } from "../package-document.ts";
import { findContents } from "./find-contents.ts";
import { placeContents } from "./place-contents.ts";

/** Counts a book. Only one chapter is in memory at a time, and no picture is unpacked. */
export async function countOutline(
  book: ChapterBook,
  listed: PackageDocument,
): Promise<Result<Outline>> {
  const { archive, goalAt } = book;
  const lists = await findContents(archive, listed, (address) => goalAt(address) !== undefined);
  if (!lists.ok) return lists;
  const { contents, printedPages } = lists.value;
  const wanted = new Set([...contents, ...printedPages].map(({ address }) => address?.id));
  const chapters: TextMeasures[] = [];
  for (const item of listed.spine) {
    const chapter = await readChapter(item, book);
    if (!chapter.ok && !isDamage(chapter.error)) return chapter;
    chapters.push(chapter.ok ? keepWanted(chapter.value, wanted) : NOTHING_COUNTED);
  }
  const measuresOf = ({ chapter }: LinkGoal): TextMeasures => chapters[chapter] ?? NOTHING_COUNTED;
  return {
    ok: true,
    value: {
      countingRule: COUNTING_RULE,
      chapters: chapters.map(({ characters, words }) => ({ characters, words })),
      contents: placeContents(lists.value, {
        findPoint: (address) => {
          const goal = goalAt(address);
          return goal && pointAt(goal, measuresOf(goal));
        },
        findMark: (address) => {
          const goal = goalAt(address);
          if (goal === undefined) return undefined;
          const measures = measuresOf(goal);
          return measures.charactersBefore.has(goal.id) ? pointAt(goal, measures) : undefined;
        },
      }),
    },
  };
}

/** A damaged chapter is measured as an empty one, so that the others can be read and the numbers of the chapters stay. */
const NOTHING_COUNTED: TextMeasures = createTextMeter().finish();

/** What is kept of a chapter when its text is let go: its length, and the letters to which the contents lead. */
function keepWanted(
  { characters, words, charactersBefore }: TextMeasures,
  wanted: ReadonlySet<string | undefined>,
): TextMeasures {
  const kept = new Map([...charactersBefore].filter(([id]) => wanted.has(id)));
  return { characters, words, charactersBefore: kept };
}
