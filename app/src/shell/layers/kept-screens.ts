// The open screens as one text, for an app whose page can end without its reader: the history of a browser outlives a reload, but not
// the page of an Android app. Whoever starts the app keeps the text, and gives it back at the next start.
import { listOpenScreens, whenScreensChange } from "./address.ts";
import { isScreenName } from "./feature.ts";
import { type HistoryWindow, layEntries } from "./history-entries.ts";
import { isBookId, type OpenScreen } from "./open-screen.ts";

/**
 * Tells the open screens now and after each change. Only once the first screen is open.
 *
 * @param tell - Gets a text for {@link reopenScreens}. It holds the ids of books, so it stays on the device.
 */
export function followScreens(tell: (screens: string) => void): void {
  const tellNow = (): void => {
    tell(JSON.stringify(listOpenScreens()));
  };
  whenScreensChange(tellNow);
  tellNow();
}

/**
 * Puts the screens of such a text into the history, so that the app begins with them and Back closes them one by one. Called before
 * the first screen is chosen: whether they can still be open is decided there. An address that names a screen counts more.
 */
export function reopenScreens(
  screens: string,
  browser: Pick<HistoryWindow, "location" | "history"> = window,
): void {
  layEntries(browser, readScreens(screens));
}

/** Reads the text. What is no screen is left out: an older version of the app may have written it. */
function readScreens(text: string): readonly OpenScreen[] {
  const listed: unknown = JSON.parse(text);
  return Array.isArray(listed) ? listed.flatMap(readScreen) : [];
}

function readScreen(one: unknown): readonly OpenScreen[] {
  if (typeof one !== "object" || one === null || !("name" in one)) return [];
  const { name } = one;
  if (typeof name !== "string" || !isScreenName(name)) return [];
  const bookId = "bookId" in one ? one.bookId : undefined;
  return [typeof bookId === "string" && isBookId(bookId) ? { name, bookId } : { name }];
}
