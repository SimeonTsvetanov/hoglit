// The kit of the page engines: what every renderer promises, however it lays out a book. For tests only.
import type { KitCheck } from "../kit.ts";
import type { ChapterDocument } from "../publication.ts";
import { assertEqual, assertFails, valueOf } from "./assertions.ts";
import { MARK_PROMISES } from "./mark-promises.ts";
import { PLACE_PROMISES } from "./place-promises.ts";
import {
  beginningOf,
  createBook,
  ESCAPE_HOST,
  ESCAPE_MESSAGE,
  optionsWith,
  type RendererBench,
  UNREADABLE,
} from "./renderer-bench.ts";
import { TEXT_PROMISES } from "./text-promises.ts";
import { TURNING_PROMISES } from "./turning-promises.ts";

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

/** Opens the book of the kit for one check, and closes the pages after it. */
async function withPages(
  { open }: RendererBench,
  chapter: number,
  check: () => Promise<void> | void,
): Promise<void> {
  const place = beginningOf(chapter);
  const pages = valueOf(await open({ ...optionsWith(createBook(CHAPTERS)), place }), "the pages");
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
 * Everything a renderer promises.
 *
 * @example
 * it.each(RENDERER_KIT)("$promise", ({ run }) => run(bench));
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
      const pages = valueOf(await bench.open(optionsWith(createBook(CHAPTERS))), "the pages");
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
      assertFails(await open(optionsWith(createBook(CHAPTERS, { loadChapter }))), UNREADABLE.code);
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
      const pages = valueOf(await open(optionsWith(createBook(CHAPTERS, { close }))), "the pages");
      pages.close();
      pages.close();
      assertEqual(isEmpty(), true, "Whether the host is empty after the end");
      assertEqual(isBookOpen, true, "Whether the book is still open");
    },
  },
  ...TURNING_PROMISES,
  ...PLACE_PROMISES,
  ...MARK_PROMISES,
  ...TEXT_PROMISES,
];
