// Opens a book in the way that the dress asks for, and changes the way while the book is open: the pages of the old one go, and those of
// the new one begin at the same place. Whoever has opened the book notices nothing.
import type { OpenPages, PageDress, PageMark, PagesOptions, Result } from "@app/core/contracts";

/** The ways to go on in a book: `flow` of the dress. */
type Flow = NonNullable<PageDress["flow"]>;

/** Opens a book in one way. */
export type OpenWay = (options: PagesOptions<HTMLElement>) => Promise<Result<OpenPages>>;

/** Loads a way when it is needed. Rejects when its part of the app is not there, as without a connection. */
type Ways = Readonly<Record<Flow, () => Promise<OpenWay>>>;

/** A way that has been loaded. */
interface LoadedWay {
  readonly flow: Flow;
  readonly open: OpenWay;
}

/** Loads what a dress asks for, or else the pages: every book can be read in them. */
async function loadWay({ flow = "pages" }: PageDress, ways: Ways): Promise<LoadedWay> {
  if (flow === "roll") {
    try {
      return { flow, open: await ways.roll() };
    } catch (cause) {
      console.warn("The book stands in pages, because the roll could not be loaded.", cause);
    }
  }
  return { flow: "pages", open: await ways.pages() };
}

/** Opens a book with the way of its dress. */
export async function openByFlow(
  options: PagesOptions<HTMLElement>,
  ways: Ways,
): Promise<Result<OpenPages>> {
  let way: LoadedWay;
  try {
    way = await loadWay(options.dress, ways);
  } catch (cause) {
    return { ok: false, error: { code: "ENGINE_NOT_LOADED", cause } };
  }
  const opened = await way.open(options);
  return opened.ok ? { ok: true, value: changeWays(options, ways, way, opened.value) } : opened;
}

/** Stands for the pages of a book, whichever way they are laid out now. */
function changeWays(
  options: PagesOptions<HTMLElement>,
  ways: Ways,
  first: LoadedWay,
  pages: OpenPages,
): OpenPages {
  let way = first;
  let now = pages;
  let marks: readonly PageMark[] = [];
  let isClosed = false;
  const isGone = (): boolean => isClosed; // because it can happen during a wait
  let changing: Promise<unknown> | undefined;

  const change = async (dress: PageDress): Promise<void> => {
    const next = await loadWay(dress, ways);
    if (isGone() || next.flow === way.flow) return now.wear(dress);
    const { place } = now.shown();
    now.deselect();
    now.close();
    const opened = await next.open({ ...options, place, dress });
    // Its chapter was read a moment ago. When the file is gone now, the pages stay empty, and the next turn says why.
    if (!opened.ok) throw new Error(`The book does not open anew: ${opened.error.code}.`);
    way = next;
    now = opened.value;
    now.mark(marks);
    if (isGone()) now.close();
  };
  /** Waits for a change that is under way. Otherwise the pages are asked at once, and answer when they always do. */
  const then = <Answer>(work: () => Promise<Answer>): Promise<Answer> =>
    changing === undefined ? work() : changing.then(work);
  return {
    shown: () => now.shown(),
    turn: (to) => then(() => now.turn(to)),
    goTo: (place, begin) => then(() => now.goTo(place, begin)),
    wear: (dress) => {
      const changed = then(() => change(dress));
      const settled = changed
        .catch(() => undefined) // it is told to who asked for it
        .then(() => {
          if (changing === settled) changing = undefined;
        });
      changing = settled;
      return changed;
    },
    mark: (next) => {
      marks = next;
      now.mark(next);
    },
    seenMarks: () => now.seenMarks(),
    deselect: () => {
      now.deselect();
    },
    readText: (chapter) => now.readText(chapter),
    close: () => {
      isClosed = true;
      now.close();
    },
  };
}
