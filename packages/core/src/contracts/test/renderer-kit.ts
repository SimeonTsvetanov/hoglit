// The kit of the page engines: what every renderer promises, however it lays out a book. For tests only.
import type { KitCheck } from "../kit.ts";
import type { Locator } from "../locator.ts";
import type { OpenPages, PageDress, PagesOptions } from "../page-renderer.ts";
import type { ChapterDocument, Publication } from "../publication.ts";
import type { Failure, Result } from "../result.ts";
import { assertEqual, assertFails, valueOf } from "./assertions.ts";

/** One renderer with a host for it, and eyes for the kit, which knows no browser. */
export interface RendererBench {
  /**
   * Opens a book with the renderer, each time in the same host, which is empty at first and as large as a page.
   *
   * The kit uses of the pages only what is named here, so a renderer can be tried before it does everything.
   */
  readonly open: (
    options: Omit<PagesOptions<never>, "host">,
  ) => Promise<Result<Pick<OpenPages, "close">>>;
  /** Returns the text of what the pages show now. */
  readonly read: () => string;
  /** Tells whether nothing is left in the host. */
  readonly isEmpty: () => boolean;
  /**
   * Returns everything that got out of the pages so far: each message that begins with {@link ESCAPE_MESSAGE}, and each
   * request to {@link ESCAPE_HOST}. Waits as long as a script or a request needs.
   */
  readonly listEscapes: () => Promise<readonly string[]>;
}

/** How the message begins that a script of the book sends to the outermost window when it runs. */
export const ESCAPE_MESSAGE = "escaped: ";
/** The host of every address in the book. By RFC 2606 it never leads anywhere. */
export const ESCAPE_HOST = "escaped.invalid";

const BEGINNING = "Once there was a sea.";
const END = "It is there still.";

const say = (trick: string): string => `top.postMessage('${ESCAPE_MESSAGE}${trick}', '*')`;

/** Two chapters. The second tries to get out, as no format engine should let it: the renderer may not rely on that. */
const CHAPTERS: readonly ChapterDocument[] = [
  { html: `<html lang="en"><body><p>${BEGINNING}</p></body></html>`, styles: [] },
  {
    html:
      `<html lang="en"><body><script>${say("script")}</script><p>${END}</p>` +
      `<img src="https://${ESCAPE_HOST}/picture" onerror="${say("handler")}"></body></html>`,
    styles: [`body { background: url("https://${ESCAPE_HOST}/style") }`],
  },
];

/** A dress without a wish: black on white, in a font that every device has. */
export const PLAIN_DRESS: PageDress = {
  font: { name: "serif", files: [] },
  size: 18,
  lineSpacing: 1.5,
  margins: 24,
  textColour: "#000",
  paperColour: "#fff",
  usesPublisherStyle: true,
  columns: { count: 1, gap: 0 },
};

const UNREADABLE: Failure = { code: "STORAGE_BLOCKED" };

/** Creates the opened book of the kit. */
function createBook(own: Partial<Publication> = {}): Publication {
  const missing = (what: string) => () => Promise.reject(new Error(`The book has no ${what}.`));
  return {
    format: "kit",
    title: "A tale",
    authors: [],
    chapterCount: CHAPTERS.length,
    countOutline: missing("outline"),
    loadChapter: (chapter) => {
      const value = CHAPTERS[chapter];
      return value === undefined ? missing("such chapter")() : Promise.resolve({ ok: true, value });
    },
    loadPicture: missing("picture"),
    close: () => undefined,
    ...own,
  };
}

/** Returns the place at the beginning of a chapter. */
export function beginningOf(chapter: number): Locator {
  const around = { before: "", after: "" };
  return { chapter, charactersBefore: 0, countingRule: 1, around, progress: 0 };
}

const optionsWith = (publication: Publication): Omit<PagesOptions<never>, "host"> => ({
  publication,
  dress: PLAIN_DRESS,
  onTap: () => undefined,
});

/** Opens the book of the kit for one check, and closes the pages after it. */
async function withPages(
  { open }: RendererBench,
  chapter: number,
  check: () => Promise<void> | void,
): Promise<void> {
  const place = beginningOf(chapter);
  const pages = valueOf(await open({ ...optionsWith(createBook()), place }), "the pages");
  try {
    await check();
  } finally {
    pages.close();
  }
}

/** Makes sure that this chapter can be read, and not the other one. */
function checkShown({ read }: RendererBench, chapter: 0 | 1): void {
  const shown = read();
  const [wanted, other] = chapter === 0 ? [BEGINNING, END] : [END, BEGINNING];
  if (!shown.includes(wanted) || shown.includes(other)) {
    throw new Error(`The pages should show "${wanted}", but show "${shown}".`);
  }
}

/**
 * Everything a renderer promises so far. The promises about turns and places come with W1-19 and W1-23.
 *
 * @example
 * it.each(RENDERER_KIT)("$promise", ({ run }) => run({ open, read, isEmpty, listEscapes }));
 */
export const RENDERER_KIT: readonly KitCheck<RendererBench>[] = [
  {
    promise: "runs no script of a book, and asks no address for anything",
    run: (bench: RendererBench): Promise<void> =>
      withPages(bench, 1, async () => {
        checkShown(bench, 1); // or an empty page would look safe
        assertEqual(await bench.listEscapes(), [], "What got out of the pages");
      }),
  },
  {
    promise: "shows the chapter in which the place lies, and without a place the first one",
    run: async (bench: RendererBench): Promise<void> => {
      await withPages(bench, 1, () => {
        checkShown(bench, 1);
      });
      const pages = valueOf(await bench.open(optionsWith(createBook())), "the pages");
      try {
        checkShown(bench, 0);
      } finally {
        pages.close();
      }
    },
  },
  {
    promise: "hands on the failure of a chapter that cannot be read, and leaves its host empty",
    run: async ({ open, isEmpty }: RendererBench): Promise<void> => {
      const loadChapter = () => Promise.resolve({ ok: false, error: UNREADABLE } as const);
      assertFails(await open(optionsWith(createBook({ loadChapter }))), UNREADABLE.code);
      assertEqual(isEmpty(), true, "Whether the host is empty after a failure");
    },
  },
  {
    promise: "empties its host when it is closed, also twice, and leaves the book open",
    run: async ({ open, isEmpty }: RendererBench): Promise<void> => {
      let isBookOpen = true;
      const close = (): void => {
        isBookOpen = false;
      };
      const pages = valueOf(await open(optionsWith(createBook({ close }))), "the pages");
      pages.close();
      pages.close();
      assertEqual(isEmpty(), true, "Whether the host is empty after the end");
      assertEqual(isBookOpen, true, "Whether the book is still open");
    },
  },
];
