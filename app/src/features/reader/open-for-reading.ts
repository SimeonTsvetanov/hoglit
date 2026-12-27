// The way of a book from the shelf to its first page.
import type {
  BookFile,
  Edition,
  ModuleContext,
  OpenPages,
  PagesOptions,
  Publication,
  Result,
  Stored,
} from "@app/core/contracts";
import { EDITION } from "@app/core/library";
import { PLACE, type Place } from "@app/core/locator";
import { fixedRenderer } from "@app/engines/fixed";
import { pageRenderer } from "@app/engines/pages";
import { storagePort, storedFilesPort } from "@app/platform/storage";
import { chooseTurn } from "./choose-turn.ts";
import { markUnshown } from "./mark-unshown.ts";

/** What stands on this device of a book: enough to open it where the reader was. */
interface KeptBook {
  readonly edition: Stored<Edition>;
  readonly file: BookFile;
  /** Missing until the reader has turned a page of the book, and when the record is damaged. */
  readonly place: Place | undefined;
}

/** A book whose pages can be read. */
export interface OpenedBook extends Pick<KeptBook, "edition"> {
  readonly pages: OpenPages;
  /** Says where a link of a chapter leads. Missing for a book whose chapters name none. */
  readonly findLink?: Publication["findLink"];
  /** Empties the host and lets the file go. */
  readonly close: () => void;
}

/** Where the pages go and how they look. */
type OpeningOptions = Pick<
  PagesOptions<HTMLElement>,
  "host" | "dress" | "onTap" | "onSwipe" | "onSelect" | "onMark" | "onLink" | "slideMs"
>;

/**
 * Opens a book at the place where the reader was, or at its beginning.
 *
 * Resolves when the first page can be read. When `options.host` leaves the window before that, it still resolves, and the
 * book has to be closed like any other.
 */
export async function openForReading(
  context: ModuleContext,
  bookId: string,
  options: OpeningOptions,
): Promise<Result<OpenedBook>> {
  const kept = await readKept(context, bookId);
  if (!kept.ok) return kept;
  // From here on the file is read, so from here on it can end the app.
  const unmark = await markUnshown(context, bookId);
  try {
    return await showPages(context, kept.value, options);
  } finally {
    // Not waited for: the reader can read, or hears why not.
    void unmark();
  }
}

async function readKept({ bodyOf }: ModuleContext, bookId: string): Promise<Result<KeptBook>> {
  const storage = bodyOf(storagePort);
  // A book has the id of the edition it began with, and that of its file.
  const [edition, file, place] = await Promise.all([
    storage.read(EDITION, bookId),
    bodyOf(storedFilesPort).open(bookId),
    storage.read(PLACE, bookId),
  ]);
  if (!edition.ok) return edition;
  if (!file.ok) return file;
  // Not from the beginning: the next turn would write over a place that is only out of reach for a moment. A damaged one is
  // out of reach for ever, and must not keep the book closed.
  if (!place.ok && place.error.code !== "RECORD_DAMAGED") return place;
  if (edition.value === undefined || file.value === undefined) {
    return { ok: false, error: { code: "FILE_NOT_READ", cause: "The book has no file here." } };
  }
  const value = {
    edition: edition.value,
    file: file.value,
    place: place.ok ? place.value : undefined,
  };
  return { ok: true, value };
}

async function showPages(
  context: ModuleContext,
  { edition, file, place }: KeptBook,
  options: OpeningOptions,
): Promise<Result<OpenedBook>> {
  const opener = await context.openerOf(file);
  if (!opener.ok) return opener;
  if (opener.value.medium === "audio") {
    throw new Error(
      "A recording has no pages. Open it with full.player, as open-book.ts of feature.library does.",
    );
  }
  const opened = await opener.value.open(file);
  if (!opened.ok) return opened;
  const publication = opened.value;
  const renderer = publication.fixedPages === undefined ? pageRenderer : fixedRenderer;
  let shown: Result<OpenPages> | undefined;
  try {
    shown = await renderer.open({
      ...options,
      isMiddle: (across) => chooseTurn(across) === undefined,
      publication,
      place: place?.locator,
    });
  } finally {
    // Also after a mistake of ours, or every other try would open the file once more.
    if (!shown?.ok) publication.close();
  }
  if (!shown.ok) return shown;
  const pages = shown.value;
  return {
    ok: true,
    value: {
      edition,
      pages,
      findLink: publication.findLink,
      close: () => {
        pages.close();
        publication.close(); // after the pages, which read from it until then
      },
    },
  };
}
