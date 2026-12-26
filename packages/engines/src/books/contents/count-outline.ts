// Counts a whole book once, chapter by chapter, and places its contents in the text on the way.
import type { Outline, Result } from "@app/core/contracts";
import { COUNTING_RULE } from "@app/core/text";
import type { LinkGoal } from "../chapter/link-names.ts";
import { createTextMeter, pointAt, type TextMeasures } from "../chapter/measure-text.ts";
import { isDamage } from "../failures.ts";
import { type BookLists, placeContents } from "./place-contents.ts";

/** A book, as far as it has to be known to count it. */
export interface CountedBook<Address> {
  readonly chapterCount: number;
  /** Reads a chapter and measures it. */
  readonly measure: (chapter: number) => Promise<Result<TextMeasures>>;
  /** Reads its contents and its printed pages as they are written. */
  readonly readLists: () => Promise<Result<BookLists<Address>>>;
  /** Returns the chapter and the element at an address, or `undefined` when no chapter is there. */
  readonly goalAt: (address: Address) => LinkGoal | undefined;
}

/** Counts a book. Only one chapter is in memory at a time, and no picture is unpacked. */
export async function countOutline<Address>({
  chapterCount,
  measure,
  readLists,
  goalAt,
}: CountedBook<Address>): Promise<Result<Outline>> {
  const lists = await readLists();
  if (!lists.ok) return lists;
  const { contents, printedPages } = lists.value;
  const wanted = new Set(
    [...contents, ...printedPages].map(({ address }) =>
      address === undefined ? undefined : goalAt(address)?.id,
    ),
  );
  const chapters: TextMeasures[] = [];
  for (let number = 0; number < chapterCount; number += 1) {
    const chapter = await measure(number);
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
