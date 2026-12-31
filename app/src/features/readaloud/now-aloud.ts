// The book that is read aloud now. There is one at most, and it is always the open one: when that closes, the voice falls silent.
import { createSubscribers, type ModuleContext } from "@app/core/contracts";
import { BOOK, EDITION } from "@app/core/library";
import { openSound } from "@app/engines/player";
import { storagePort, storedFilesPort } from "@app/platform/storage";
import { useSyncExternalStore } from "react";
import { currentBook } from "../../shell/reading/index.ts";
import { Aloud } from "./aloud.ts";
import type { AloudView } from "./aloud-view.ts";
import { loadVoices } from "./kept-voices.ts";
import type { AboutBook } from "./shown-outside.ts";

let now: Aloud | undefined;
/** Counts the beginnings and the ends, because a voice that is still on its way may not begin after it was stopped. */
let calls = 0;
const subscribers = createSubscribers((cause) => {
  console.error("What shows the reading aloud was not drawn. The cause follows.", cause);
});

const current = (): Aloud | undefined => now;

/** Begins to read a book aloud, at the page that is open. What played before is closed. */
export async function startAloud(context: ModuleContext, bookId: string): Promise<void> {
  endAloud(bookId);
  const call = calls;
  const book = currentBook(bookId);
  if (book?.outline === undefined) return;
  openSound.replace();
  book.readAloud(true); // the buttons are there at once, before the device has named its voices
  const [voices, about] = await Promise.all([
    loadVoices(context),
    readAbout(context, bookId, book.editionId),
  ]);
  if (call !== calls || currentBook(bookId) === undefined) return;
  const onEnded = (): void => {
    endAloud(bookId);
  };
  now = new Aloud(context, { book, outline: book.outline, voices, about, onEnded });
  subscribers.callAll();
  await now.begin();
}

/** Stops the voice for good, and gives the page back to the reader. */
export function endAloud(bookId: string): void {
  calls += 1;
  const last = now;
  now = undefined;
  last?.end();
  currentBook(bookId)?.readAloud(false);
  if (last !== undefined) subscribers.callAll();
}

/** Reads what the lock screen shows. What cannot be read is left out: the voice speaks without it. */
async function readAbout(
  { bodyOf }: ModuleContext,
  bookId: string,
  editionId: string,
): Promise<AboutBook> {
  const [book, edition] = await Promise.all([
    bodyOf(storagePort).read(BOOK, bookId),
    bodyOf(storagePort).read(EDITION, editionId),
  ]);
  const { title = "", authors = [] } = (book.ok ? book.value : undefined) ?? {};
  const cover = edition.ok ? edition.value?.cover : undefined;
  const file = cover && (await bodyOf(storedFilesPort).open(cover.fingerprint));
  const opened = file?.ok ? file.value : undefined;
  return {
    title,
    author: authors.join(", "),
    cover: cover && opened?.blob?.slice(0, opened.size, cover.mediaType),
  };
}

/** Returns the book that is read aloud, and draws the component again when another one is, or none. */
export function useAloud(): Aloud | undefined {
  return useSyncExternalStore(subscribers.add, current);
}

/** Returns how the voice is now, and draws the component again with each change. */
export function useAloudView({ subscribe, current }: Aloud): AloudView {
  return useSyncExternalStore(subscribe, current);
}
