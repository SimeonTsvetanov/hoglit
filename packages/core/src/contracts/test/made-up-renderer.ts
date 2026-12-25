// A renderer without a browser, so that the kit can be tried where there is none. Each of its steps can be made wrong: the
// renderers with a fault stand in broken-renderers.ts.
import type { Locator } from "../locator.ts";
import type { ChapterText } from "../page-marks.ts";
import type { OpenPages, PageDress, PagesShown } from "../page-renderer.ts";
import type { Publication } from "../publication.ts";
import type { Result } from "../result.ts";
import { createSlateMarks, type MarkedPage, type MarkSteps, SOUND_MARKS } from "./made-up-marks.ts";
import { ESCAPE_HOST, ESCAPE_MESSAGE, type RendererBench } from "./renderer-bench.ts";

/** The page that is written on the slate: the host of this renderer. */
interface SlatePage {
  readonly chapter: number;
  /** The pages of that chapter. Each holds one paragraph. */
  readonly pages: readonly string[];
  readonly page: number;
}

/** The steps of the made-up renderer. Each of them can be replaced by a wrong one. */
interface Steps extends MarkSteps {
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
  /** Finds the page of a place among those of its chapter. */
  readonly find: (pages: readonly string[], place: Locator) => number;
  /** Leads from the page of a place to the one with which the book opens in a dress. */
  readonly openIn: (page: number, dress: PageDress) => number;
  /** How many letters behind the beginning of the page the place is told. */
  readonly tellsLater: number;
  /** Where a new dress or window leads. */
  readonly layOutAnew: {
    readonly dress: (page: number) => number;
    readonly window: (page: number) => number;
  };
  /** What becomes of a move into a chapter that cannot be read. */
  readonly tellFailure: (failure: Result<never>, shown: PagesShown) => Result<PagesShown>;
  readonly leftAfterFailedMove: (old: string) => string;
  /** Whether a move waits for the one before. */
  readonly isPatient: boolean;
  /** What is told of the text of a chapter. */
  readonly tellText: (text: ChapterText) => ChapterText;
  /** Whether the chapter stays that is shown while the text of another one is read. */
  readonly readsAside: boolean;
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
  find: findPage,
  openIn: (page) => page,
  tellsLater: 0,
  layOutAnew: { dress: (page) => page, window: (page) => page },
  tellFailure: (failure) => failure,
  leftAfterFailedMove: (old) => old,
  isPatient: true,
  tellText: (text) => text,
  readsAside: true,
  ...SOUND_MARKS,
};

/** Creates a bench on which every promise of the kit holds or, with a wrong step, not. */
export function createSlateBench(own: Partial<Steps> = {}): RendererBench {
  const steps = { ...SOUND, ...own };
  const slate: Slate = { text: "", lookAgain: () => undefined };
  const marks = createSlateMarks(steps);
  return {
    open: async ({ publication, place, dress, onSelect }) => {
      const chapter = steps.choose(place?.chapter);
      const pages = await readPages(publication, chapter, steps);
      if (!pages.ok) {
        slate.text = steps.leftAfterFailure;
        return pages;
      }
      const found = place === undefined ? 0 : steps.find(pages.value, place);
      const page = steps.openIn(found, dress);
      const first = { chapter, pages: pages.value, page };
      const { where, ...moves } = createMoves(publication, first, slate, steps);
      const { mark, seenMarks, deselect } = marks.open(() => slatePage(where()), onSelect);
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
      const readText: OpenPages["readText"] = async (number) => {
        const read = await readPages(publication, number, steps);
        if (!read.ok) return read;
        if (!steps.readsAside) slate.text = read.value[0] ?? "";
        return { ok: true, value: steps.tellText(textOfPages(read.value)) };
      };
      return { ok: true, value: { ...moves, mark, seenMarks, deselect, readText, close } };
    },
    read: () => withoutTags(slate.text),
    readMarked: marks.readMarked,
    select: marks.select,
    resize: () => {
      slate.lookAgain();
      return Promise.resolve();
    },
    isEmpty: () => slate.text === "",
    // A browser would run and fetch what stands there.
    listEscapes: () =>
      Promise.resolve([ESCAPE_MESSAGE, ESCAPE_HOST].filter((sign) => slate.text.includes(sign))),
  };
}

/** The host of this renderer. */
interface Slate {
  text: string;
  /** Told that the slate has another size. */
  lookAgain: () => void;
}

const withoutTags = (html: string): string => html.replaceAll(/<[^>]*>/g, "");

/** The text of a chapter. Each of its pages is a paragraph, so each begins a line. */
function textOfPages(pages: readonly string[]): ChapterText {
  const texts = pages.map(withoutTags);
  const lines = texts.map((_, index) => texts.slice(0, index).join("").length);
  return { text: texts.join(""), lines, language: "en" };
}

/** Finds the page on which a place stands: by its words or, without any, by its share. */
function findPage(pages: readonly string[], { around, progress }: Locator): number {
  const texts = pages.map(withoutTags);
  const text = texts.join("");
  const words = text.indexOf(around.before + around.after);
  const isKnown = around.after !== "" && words !== -1;
  const offset = isKnown ? words + around.before.length : progress * text.length;
  let end = 0;
  return texts.findIndex((page) => (end += page.length) > offset);
}

/** Returns the text of a page and of its chapter, as made-up-marks.ts needs it. */
function slatePage({ chapter, pages, page }: SlatePage): MarkedPage {
  const texts = pages.map(withoutTags);
  const text = texts.join("");
  const start = texts.slice(0, page).join("").length;
  const end = start + (texts[page] ?? "").length;
  return { chapter, text, start, end, placeOf: (offset) => placeIn({ chapter, text }, offset) };
}

/** Tells the place of the letter with which a page begins, or of one some letters `later`. */
function placeOf(at: SlatePage, later: number): Locator {
  const { start, placeOf: place } = slatePage(at);
  return place(start + later);
}

function placeIn(
  { chapter, text }: { readonly chapter: number; readonly text: string },
  offset: number,
): Locator {
  return {
    chapter,
    charactersBefore: offset,
    countingRule: 1,
    around: {
      before: text.slice(Math.max(0, offset - 40), offset),
      after: text.slice(offset, offset + 60),
    },
    progress: offset / text.length,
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

/** Writes the first page, and returns the functions that lead away from it. */
function createMoves(
  book: Publication,
  first: SlatePage,
  slate: Slate,
  steps: Steps,
): Pick<OpenPages, "shown" | "turn" | "goTo" | "wear"> & { readonly where: () => SlatePage } {
  let at = first;
  const shown = (): PagesShown => ({
    place: placeOf(at, steps.tellsLater),
    isEnd: steps.isEnd(at, book),
  });
  const write = (next: SlatePage): Result<PagesShown> => {
    at = next;
    slate.text = next.pages[next.page] ?? "";
    return { ok: true, value: shown() };
  };
  write(first);
  slate.lookAgain = () => void write({ ...at, page: steps.layOutAnew.window(at.page) });

  /** Shows another chapter, or tells why it cannot. */
  const enter = async (
    chapter: number,
    choosePage: (pages: readonly string[]) => number,
  ): Promise<Result<PagesShown>> => {
    const pages = await readPages(book, chapter, steps);
    if (pages.ok) return write({ chapter, pages: pages.value, page: choosePage(pages.value) });
    slate.text = steps.leftAfterFailedMove(slate.text);
    return steps.tellFailure(pages, shown());
  };
  const turnOnce = (way: 1 | -1): Promise<Result<PagesShown>> => {
    const page = steps.step(at.page, way);
    if (page >= 0 && page < at.pages.length) return Promise.resolve(write({ ...at, page }));
    const chapter = at.chapter + way;
    if (chapter < 0 || chapter >= book.chapterCount) return Promise.resolve(write(at));
    return enter(chapter, way === 1 ? () => 0 : steps.pageFromBehind);
  };

  let before: Promise<unknown> = Promise.resolve();
  const inOrder = (move: () => Promise<Result<PagesShown>>): Promise<Result<PagesShown>> => {
    const moved = steps.isPatient ? before.then(move) : move();
    before = moved;
    return moved;
  };
  return {
    where: () => at,
    shown,
    turn: (to) => inOrder(() => turnOnce(to === "forward" ? 1 : -1)),
    goTo: (place) => inOrder(() => enter(place.chapter, (pages) => steps.find(pages, place))),
    wear: () => {
      write({ ...at, page: steps.layOutAnew.dress(at.page) });
      return Promise.resolve();
    },
  };
}
