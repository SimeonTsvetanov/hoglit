// A renderer without a browser, so that the kit can be tried where there is none, and the same renderer with one fault at a
// time. For the test of the kit only: a promise that no broken renderer breaks would prove nothing.
import type { TurnWay } from "../page-renderer.ts";
import type { Publication } from "../publication.ts";
import type { Result } from "../result.ts";
import {
  ESCAPE_HOST,
  ESCAPE_MESSAGE,
  type PagesOfKit,
  type RendererBench,
} from "./renderer-bench.ts";

/** The page that is written on the slate: the host of this renderer. */
interface SlatePage {
  readonly chapter: number;
  /** The pages of that chapter. Each holds one paragraph. */
  readonly pages: readonly string[];
  readonly page: number;
}

/** The steps of the made-up renderer. Each of them can be replaced by a wrong one. */
interface Steps {
  /** Chooses the chapter to show. */
  readonly choose: (chapter: number | undefined) => number;
  /** Takes out of a chapter what may not be shown. */
  readonly clean: (html: string) => string;
  /** What is left in the host when the chapter cannot be read. */
  readonly leftAfterFailure: string;
  /** What is left in the host after the end. */
  readonly leftAfterClose: string;
  /** What a second `close` does. */
  readonly closeAgain: () => void;
  /** What closing the pages does to the book, which is not theirs: nothing. */
  readonly touchBook: (book: Publication) => void;
  /** Where a turn leads in the chapter. */
  readonly step: (page: number, way: 1 | -1) => number;
  /** The page that is shown of a chapter into which the reader turned back. */
  readonly pageFromBehind: (pages: readonly string[]) => number;
  readonly isEnd: (at: SlatePage, book: Publication) => boolean;
  /** What becomes of a turn into a chapter that cannot be read. */
  readonly tellFailure: (failure: Result<never>) => Result<{ readonly isEnd: boolean }>;
  readonly leftAfterFailedTurn: (old: string) => string;
  /** Whether a turn waits for the one before. */
  readonly isPatient: boolean;
}

const SOUND: Steps = {
  choose: (chapter = 0) => chapter,
  clean: (html) => /<p>.*<\/p>/.exec(html)?.[0] ?? "",
  leftAfterFailure: "",
  leftAfterClose: "",
  closeAgain: () => undefined,
  touchBook: () => undefined,
  step: (page, way) => page + way,
  pageFromBehind: ({ length }) => length - 1,
  isEnd: ({ chapter, pages, page }, book) =>
    chapter === book.chapterCount - 1 && page === pages.length - 1,
  tellFailure: (failure) => failure,
  leftAfterFailedTurn: (old) => old,
  isPatient: true,
};

/** Creates a bench on which every promise of the kit holds or, with a wrong step, not. */
export function createSlateBench(own: Partial<Steps> = {}): RendererBench {
  const steps = { ...SOUND, ...own };
  const slate = { text: "" };
  return {
    open: async ({ publication, place }) => {
      const chapter = steps.choose(place?.chapter);
      const pages = await readPages(publication, chapter, steps);
      if (!pages.ok) {
        slate.text = steps.leftAfterFailure;
        return pages;
      }
      const turn = createTurn(publication, { chapter, pages: pages.value, page: 0 }, slate, steps);
      let isOpen = true;
      const close = (): void => {
        if (!isOpen) {
          steps.closeAgain();
          return;
        }
        isOpen = false;
        slate.text = steps.leftAfterClose;
        steps.touchBook(publication);
      };
      return { ok: true, value: { turn, close } };
    },
    read: () => slate.text.replaceAll(/<[^>]*>/g, ""),
    isEmpty: () => slate.text === "",
    // A browser would run and fetch what stands there.
    listEscapes: () =>
      Promise.resolve([ESCAPE_MESSAGE, ESCAPE_HOST].filter((sign) => slate.text.includes(sign))),
  };
}

/** Reads a chapter and makes a page of each paragraph. */
async function readPages(
  book: Publication,
  chapter: number,
  { clean }: Steps,
): Promise<Result<readonly string[]>> {
  const loaded = await book.loadChapter(chapter);
  return loaded.ok
    ? { ok: true, value: clean(loaded.value.html).split(/(?<=<\/p>)(?=<p>)/) }
    : loaded;
}

/** Writes the first page, and returns the function that turns from it. */
function createTurn(
  book: Publication,
  first: SlatePage,
  slate: { text: string },
  steps: Steps,
): PagesOfKit["turn"] {
  let at = first;
  const write = (next: SlatePage): { isEnd: boolean } => {
    at = next;
    slate.text = next.pages[next.page] ?? "";
    return { isEnd: steps.isEnd(next, book) };
  };
  write(first);

  const turnOnce = async (way: 1 | -1): Promise<Result<{ isEnd: boolean }>> => {
    const page = steps.step(at.page, way);
    if (page >= 0 && page < at.pages.length) return { ok: true, value: write({ ...at, page }) };
    const chapter = at.chapter + way;
    if (chapter < 0 || chapter >= book.chapterCount) return { ok: true, value: write(at) };
    const pages = await readPages(book, chapter, steps);
    if (!pages.ok) {
      slate.text = steps.leftAfterFailedTurn(slate.text);
      return steps.tellFailure(pages);
    }
    const from = way === 1 ? 0 : steps.pageFromBehind(pages.value);
    return { ok: true, value: write({ chapter, pages: pages.value, page: from }) };
  };

  let before: Promise<unknown> = Promise.resolve();
  return (to: TurnWay) => {
    const go = () => turnOnce(to === "forward" ? 1 : -1);
    const turned = steps.isPatient ? before.then(go) : go();
    before = turned;
    return turned;
  };
}

/** One renderer that is wrong on purpose. */
interface BrokenRenderer {
  /** What it does wrong, read after "a renderer that". */
  readonly fault: string;
  readonly bench: RendererBench;
  /** Every promise of the kit that it breaks, and no other. */
  readonly breaks: readonly string[];
}

const SAFE = "runs no script of a book, and asks no address for anything";
const CHOOSES = "shows the chapter in which the place lies, and without a place the first one";
const FAILS = "hands on the failure of a chapter that cannot be read, and leaves its host empty";
const FORWARD = "shows every word once and in order on the way to the end, and stays there";
const BACK = "shows the same pages on the way back, and stays at the beginning";
const FAST = "counts every turn, also those that are asked for while another one is under way";
const GOES_ON =
  "keeps its page when the next chapter cannot be read, tells why, and goes on once it can";
const CLOSES = "empties its host when it is closed, also twice, and leaves the book open";

/** The renderers that the kit has to catch. */
export const BROKEN_RENDERERS: readonly BrokenRenderer[] = [
  {
    fault: "shows a chapter as the book has it",
    bench: createSlateBench({ clean: (html) => html }),
    breaks: [SAFE],
  },
  {
    fault: "is safe because it shows nothing",
    bench: createSlateBench({ clean: () => "" }),
    breaks: [SAFE, CHOOSES, FORWARD, GOES_ON],
  },
  {
    fault: "always begins at the beginning",
    bench: createSlateBench({ choose: () => 0 }),
    breaks: [SAFE, CHOOSES], // because the chapter that tries to get out is the second one
  },
  {
    fault: "begins with the last chapter when nobody says where",
    bench: createSlateBench({ choose: (chapter = 1) => chapter }),
    breaks: [CHOOSES, FORWARD, BACK, GOES_ON],
  },
  {
    fault: "leaves an empty page behind when a chapter cannot be read",
    bench: createSlateBench({ leftAfterFailure: "<p></p>" }),
    breaks: [FAILS],
  },
  {
    fault: "leaves something behind when it is closed",
    bench: createSlateBench({ leftAfterClose: "<p></p>" }),
    breaks: [CLOSES],
  },
  {
    fault: "cannot be closed twice",
    bench: createSlateBench({
      closeAgain: () => {
        throw new Error("It is closed already.");
      },
    }),
    breaks: [CLOSES],
  },
  {
    fault: "closes the book, which belongs to somebody else",
    bench: createSlateBench({
      touchBook: ({ close }) => {
        close();
      },
    }),
    breaks: [CLOSES],
  },
  {
    fault: "leaves a page out",
    bench: createSlateBench({ step: (page, way) => page + 2 * way }),
    breaks: [FORWARD, BACK],
  },
  {
    fault: "turns back to the beginning of the chapter before",
    bench: createSlateBench({ pageFromBehind: () => 0 }),
    breaks: [BACK],
  },
  {
    fault: "never says that the end is reached",
    bench: createSlateBench({ isEnd: () => false }),
    breaks: [FORWARD, BACK, FAST],
  },
  {
    fault: "forgets where it is when it is asked for many turns at once",
    bench: createSlateBench({ isPatient: false }),
    breaks: [FAST],
  },
  {
    fault: "says nothing about a chapter that cannot be read",
    bench: createSlateBench({ tellFailure: () => ({ ok: true, value: { isEnd: false } }) }),
    breaks: [GOES_ON],
  },
  {
    fault: "is empty after a turn into a chapter that cannot be read",
    bench: createSlateBench({ leftAfterFailedTurn: () => "" }),
    breaks: [GOES_ON],
  },
];
