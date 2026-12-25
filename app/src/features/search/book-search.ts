// One search through a whole book, chapter by chapter, while the reader goes on typing. It knows no screen.
import type { ChapterText, Result } from "@app/core/contracts";
import { canSearchFor, prepareTextSearch, type TextPiece, type TextSearch } from "@app/core/text";

/** A place that was found: offsets in the text of a chapter. */
export interface Found extends TextPiece {
  readonly chapter: number;
}

/** What a search knows so far. */
export interface SearchView {
  readonly typed: string;
  /** In the order of the book. */
  readonly found: readonly Found[];
  /** `idle`: too little is typed. `searching`: more can still come. */
  readonly state: "idle" | "searching" | "done";
  /** How many chapters could not be read. What stands in them is not found. */
  readonly unread: number;
}

/** A search in one book. */
export interface BookSearch {
  readonly current: () => SearchView;
  readonly subscribe: (onChange: () => void) => () => void;
  /** Begins again with what is typed now. A search before it stops. */
  readonly type: (typed: string) => void;
  /** Returns the text of a chapter in which something was found. */
  readonly textOf: (chapter: number) => ChapterText | undefined;
  /** Stops, and lets the texts go. */
  readonly end: () => void;
}

/** The book in which is searched. */
export interface SearchedBook {
  readonly chapterCount: number;
  readonly readText: (chapter: number) => Promise<Result<ChapterText>>;
}

/** A chapter that was read once. It stays until the end, so that the next letter that is typed has its answer at once. */
interface ReadyChapter {
  readonly text: ChapterText;
  readonly find: TextSearch;
}

/**
 * Creates a search. It reads a chapter only when somebody has typed something, and each only once.
 *
 * @param onChange - Told of every new view.
 */
export function createBookSearch(
  { chapterCount, readText }: SearchedBook,
  onChange: () => void,
): Omit<BookSearch, "subscribe"> {
  /** `undefined` for one that cannot be read. */
  const ready = new Map<number, ReadyChapter | undefined>();
  let view: SearchView = { typed: "", found: [], state: "idle", unread: 0 };
  let run = 0;

  function show(next: SearchView): void {
    view = next;
    onChange();
  }

  async function prepare(chapter: number): Promise<void> {
    const text = await readText(chapter);
    if (!text.ok) console.warn(`Chapter ${String(chapter)} was not searched:`, text.error);
    const { value } = text.ok ? text : { value: undefined };
    ready.set(chapter, value && { text: value, find: prepareTextSearch(value.text, value.lines) });
  }

  async function search(typed: string): Promise<void> {
    run += 1;
    const own = run;
    const found: Found[] = [];
    let unread = 0;
    for (let chapter = 0; chapter < chapterCount; chapter += 1) {
      if (!ready.has(chapter)) {
        show({ typed, found: [...found], state: "searching", unread });
        await prepare(chapter);
        if (own !== run) return;
      }
      const known = ready.get(chapter);
      if (known === undefined) unread += 1;
      for (const piece of known?.find(typed) ?? []) found.push({ chapter, ...piece });
    }
    show({ typed, found, state: "done", unread });
  }

  return {
    current: () => view,
    type: (typed) => {
      if (canSearchFor(typed)) {
        void search(typed);
        return;
      }
      run += 1;
      show({ typed, found: [], state: "idle", unread: 0 });
    },
    textOf: (chapter) => ready.get(chapter)?.text,
    end: () => {
      run += 1;
      ready.clear();
    },
  };
}
