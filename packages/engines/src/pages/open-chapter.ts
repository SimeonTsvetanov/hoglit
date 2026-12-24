// Opens one chapter: reads it, cleans it, lets the copied engine lay it out, and lets everything go again.
import type { ChapterDocument, OpenPages, PagesOptions, Result } from "@app/core/contracts";
import "../vendor/foliate-js/paginator.js"; // makes the element <foliate-paginator> known
import type { Paginator } from "../vendor/foliate-js/paginator.js";
import { createPictureAddresses } from "./picture-addresses.ts";
import { prepareChapter, type ReadyChapter } from "./prepare-chapter.ts";
import { passOnInput } from "./pass-on-input.ts";

/** What of `OpenPages` is built. `turn` comes with W1-19, `shown`, `goTo` and `wear` with W1-23; then this type goes. */
export type PagesSoFar = Pick<OpenPages, "close">;

/**
 * The two walls between a book and the reader that this module builds itself. The third, the security policy, belongs to the
 * page. They are an argument so that the tests can take one away and see whether the others hold. The app leaves the argument
 * out and gets both.
 */
export interface Walls {
  /** The cleaning: makes a chapter ready to be put into its frame. */
  readonly prepare: (chapter: ChapterDocument, bookLanguage?: string) => ReadyChapter;
  /** The locked frame: the paginator makes one that runs no script, unless it is told otherwise. */
  readonly createPaginator: () => Paginator;
}

const WALLS: Walls = {
  prepare: prepareChapter,
  createPaginator: () => document.createElement("foliate-paginator"),
};

/** The paginator wants an address for each chapter, and never opens it (change `empty-frame` of the copied engine). */
const NO_ADDRESS = "the chapter is put in by us";

/**
 * Shows the chapter of `options.place`, or the first one. Resolves when its text can be read; its pictures follow. When
 * `host` leaves the page before that, it resolves too, and the pages are closed already.
 *
 * @returns The failure of the publication when it cannot give the chapter. Then `host` was not touched.
 */
export async function openChapter(
  { host, publication, place, onTap }: PagesOptions<HTMLElement>,
  { prepare, createPaginator }: Walls = WALLS,
): Promise<Result<PagesSoFar>> {
  // Before anything stands in the host. The paginator itself would only write a warning about a chapter that failed.
  const loaded = await publication.loadChapter(place?.chapter ?? 0);
  if (!loaded.ok) return loaded;
  const chapter = prepare(loaded.value, publication.language);

  const pictures = createPictureAddresses(publication);
  const paginator = createPaginator();
  paginator.addEventListener("load", ({ detail: { doc } }) => {
    chapter.fill(doc);
    passOnInput({ frame: doc, paginator, host, onTap });
  });
  // W1-19 gives all chapters of the book, or their pieces, instead of this one.
  const section = { load: () => Promise.resolve(NO_ADDRESS), unload: pictures.release };
  paginator.open({ sections: [section] });
  host.append(paginator);
  const isShown = await showFirstPage(paginator);

  let isOpen = true;
  const close = (): void => {
    if (!isOpen) return;
    isOpen = false;
    paginator.destroy(); // calls `unload`
    paginator.remove();
  };
  // Not awaited: the text comes first (docs/adr/002-how-a-page-of-a-book-is-shown.md, point 4). W1-19 draws only the
  // pictures that are near.
  if (isShown) void pictures.draw(chapter.pictures);
  else close();
  return { ok: true, value: { close } };
}

/**
 * Shows the first page, and tells whether it is there. It is not when the paginator leaves the page first, because the reader
 * tapped Back while the book opened: a frame outside the page never loads, and `goTo` would wait for it for ever.
 */
async function showFirstPage(paginator: Paginator): Promise<boolean> {
  const { promise: gone, resolve: tellGone } = Promise.withResolvers<false>();
  const lookForIt = (): void => {
    // A moment later, because `destroy` fails until the paginator has made its frame.
    if (!paginator.isConnected) setTimeout(tellGone, 0, false);
  };
  const observer = new MutationObserver(lookForIt);
  observer.observe(document, { childList: true, subtree: true });
  lookForIt(); // the host may have left while the chapter was read
  try {
    return await Promise.race([paginator.goTo({ index: 0 }).then(() => true), gone]);
  } finally {
    observer.disconnect();
  }
}
