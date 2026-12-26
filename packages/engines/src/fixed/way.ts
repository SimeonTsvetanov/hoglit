// The way through a book with fixed pages: which of them are seen, and which come next.
import type {
  Locator,
  OpenPages,
  PageDress,
  PageMark,
  PagesOptions,
  PagesShown,
  Result,
  TurnWay,
} from "@app/core/contracts";
import { writeLocator } from "@app/core/locator";
import { findSpread, laySpreads } from "./spreads.ts";
import type { Stage } from "./stage.ts";
import { stepOnPage } from "./zoom.ts";

/** Leads through the book. */
interface Way extends Pick<OpenPages, "shown" | "turn" | "goTo" | "wear" | "seenMarks" | "mark"> {
  /** Shows the page at which the book is opened. */
  readonly begin: () => Promise<Result<void>>;
  /** Shows the same page in a window of another size. */
  readonly layAgain: () => void;
  /** Says whether there are pages to which a turn leads. */
  readonly hasBeside: (way: TurnWay) => boolean;
}

/** Creates the way of one book over its stage. */
export function createWay(options: PagesOptions<HTMLElement>, stage: Stage): Way {
  const { chapterCount: pageCount } = options.publication;
  let { dress } = options;
  let spreads = laySpreads(pageCount, dress.columns.count);
  let place = placeOf(options.place?.chapter ?? 0, pageCount);
  const marks = createPageMarks(() => spreads[spreadNow()] ?? []);
  let size = "";
  const inTurn = createQueue();

  const spreadNow = (): number => findSpread(spreads, place.chapter);
  const firstPageTo = (way: TurnWay): number | undefined =>
    spreads[spreadNow() + (way === "forward" ? 1 : -1)]?.[0];
  const stepTo = (way: TurnWay) =>
    dress.fit === "width" ? stepOnPage(stage.frame(), stage.view(), way) : undefined;
  const shown = (): PagesShown => ({
    place,
    isEnd: firstPageTo("forward") === undefined && stepTo("forward") === undefined,
    page: { ...numberPages(spreads[spreadNow()]), count: pageCount },
  });
  const lay = (): Promise<Result<void>> => {
    spreads = laySpreads(pageCount, dress.columns.count);
    size = sizeOf(stage);
    stage.lay(spreads, dress);
    return stage.show(spreadNow());
  };
  const showPage = async (page: number, way?: TurnWay): Promise<Result<PagesShown>> => {
    const there = await stage.show(findSpread(spreads, page), way);
    if (!there.ok) return there;
    place = placeOf(page, pageCount);
    return { ok: true, value: shown() };
  };
  const turn = async (way: TurnWay): Promise<Result<PagesShown>> => {
    const step = stage.isDragged() ? undefined : stepTo(way); // a finger that pushes a page aside wants the next one
    const next = firstPageTo(way);
    if (step === undefined && next !== undefined) {
      const turned = await showPage(next, way);
      if (!turned.ok) stage.settle();
      return turned;
    }
    if (step !== undefined) stage.look(step, true);
    stage.settle();
    return { ok: true, value: shown() };
  };

  return {
    shown,
    begin: lay,
    layAgain: () => {
      if (sizeOf(stage) !== size) void inTurn(lay);
    },
    hasBeside: (way) => firstPageTo(way) !== undefined,
    turn: (way) => inTurn(() => turn(way)),
    goTo: ({ chapter }) => inTurn(() => showPage(Math.min(chapter, pageCount - 1))),
    wear: (next: PageDress) =>
      inTurn(async () => {
        dress = next;
        await lay();
      }),
    ...marks,
  };
}

/** Knows which marks lie on the pages that are seen. In a picture nothing is drawn behind letters, but a page can have a bookmark. */
function createPageMarks(listSeen: () => readonly number[]): Pick<OpenPages, "mark" | "seenMarks"> {
  let marks: readonly PageMark[] = [];
  return {
    mark: (next) => {
      marks = next;
    },
    seenMarks: () => {
      const seen = listSeen();
      return marks.filter(({ from }) => seen.includes(from.chapter)).map(({ id }) => id);
    },
  };
}

/** Does one thing after another, so that two turns that are asked for at once both count. */
function createQueue(): <Answer>(work: () => Promise<Answer>) => Promise<Answer> {
  let last: Promise<unknown> = Promise.resolve();
  return (work) => {
    const answer = last.then(work);
    last = answer.catch(() => undefined); // it is told to who asked for it
    return answer;
  };
}

/** Numbers the pages that are seen as a reader counts them, from 1. */
const numberPages = ([first = 0, last = first]: readonly number[] = []) => ({
  number: first + 1,
  last: last + 1,
});

/** Two sizes are the same when they are the same word. */
const sizeOf = ({ element }: Stage): string =>
  `${String(element.clientWidth)} ${String(element.clientHeight)}`;

/** The place of a page is its beginning. One behind the end, from a file that has changed, is the last. */
function placeOf(page: number, pageCount: number): Locator {
  return writeLocator("", { chapter: Math.min(page, pageCount - 1), offset: 0 });
}
