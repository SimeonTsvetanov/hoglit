// The marks and the selection of the renderer without a browser (made-up-renderer.ts). Each step can be made wrong here too.
import type { Locator } from "../locator.ts";
import type { PageMark } from "../page-marks.ts";
import type { OpenPages, PagesOptions } from "../page-renderer.ts";
import type { RendererBench } from "./renderer-bench.ts";
import { KIT_TONE } from "./renderer-bench.ts";

/** A page of a chapter, as offsets in the text of that chapter. */
export interface MarkedPage {
  readonly chapter: number;
  readonly text: string;
  readonly start: number;
  readonly end: number;
  readonly placeOf: (offset: number) => Locator;
}

/** The steps that a broken renderer replaces. */
export interface MarkSteps {
  /** Where a mark ends that should end at an offset. */
  readonly marksTo: (end: number) => number;
  /** Whether a mark whose words are gone is drawn all the same. */
  readonly marksGoneWords: boolean;
  readonly tellsEnd: boolean;
  readonly seesAll: boolean;
}

/** The right steps. */
export const SOUND_MARKS: MarkSteps = {
  marksTo: (end) => end,
  marksGoneWords: false,
  tellsEnd: true,
  seesAll: false,
};

type OpenMarks = Pick<OpenPages, "mark" | "seenMarks" | "deselect">;

/** The marks of a bench, which lie on the pages that were opened last. */
interface SlateMarks extends Pick<RendererBench, "readMarked" | "select"> {
  readonly open: (page: () => MarkedPage, onSelect: PagesOptions<never>["onSelect"]) => OpenMarks;
}

/** Creates them. */
export function createSlateMarks(steps: MarkSteps): SlateMarks {
  let page: (() => MarkedPage) | undefined;
  let tell: PagesOptions<never>["onSelect"];
  let marks: readonly PageMark[] = [];
  const onPage = (): readonly SpanOnPage[] =>
    page === undefined ? [] : findSpans(marks, page(), steps);
  return {
    open: (nextPage, onSelect) => {
      page = nextPage;
      tell = onSelect;
      marks = [];
      return {
        mark: (next) => (marks = next),
        seenMarks: () =>
          (steps.seesAll ? marks : onPage().map(({ mark }) => mark)).map(({ id }) => id),
        deselect: () => {
          if (steps.tellsEnd) tell?.(undefined);
        },
      };
    },
    readMarked: () =>
      onPage()
        .filter(({ mark }) => mark.tone === KIT_TONE)
        .map(({ words }) => words)
        .join(" "),
    select: (words) => {
      if (page === undefined) throw new Error("No book is open.");
      const { text, start, placeOf } = page();
      const from = text.indexOf(words, start);
      tell?.({ words, from: placeOf(from), to: placeOf(from + words.length), down: 0 });
      return Promise.resolve();
    },
  };
}

/** A mark with those of its words that stand on the page. */
interface SpanOnPage {
  readonly mark: PageMark;
  readonly words: string;
}

function findSpans(
  marks: readonly PageMark[],
  { chapter, text, start, end }: MarkedPage,
  { marksTo, marksGoneWords }: MarkSteps,
): readonly SpanOnPage[] {
  const find = ({ around: { before, after } }: Locator): number => {
    const at = text.indexOf(before + after);
    return at === -1 ? at : at + before.length;
  };
  return marks.flatMap((mark) => {
    if (mark.from.chapter !== chapter) return [];
    let [from, to] = [find(mark.from), find(mark.to)];
    if (from === -1 || to === -1) {
      if (!marksGoneWords) return [];
      [from, to] = [start, end];
    }
    const isSeen = from < end && Math.max(to, from + 1) > start;
    const words = text.slice(Math.max(from, start), Math.min(marksTo(to), end));
    return isSeen ? [{ mark, words }] : [];
  });
}
