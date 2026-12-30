// Opens and closes screens for the whole app. A page has one address, so there is one list of open screens, and these are
// plain functions that any button can call.
import { useSyncExternalStore } from "react";
import type { Registry } from "../registry/index.ts";
import type { ScreenName } from "./feature.ts";
import { chooseFirstScreens } from "./first-screens.ts";
import { readScreens } from "./history-entries.ts";
import { createFindMissingBooks } from "./missing-books.ts";
import { isBookId, type OpenScreen } from "./open-screen.ts";
import { createScreenHistory, type OpenScreens, type ScreenHistory } from "./screen-history.ts";
import { tidyScreens } from "./screen-list.ts";

/** The open screens of the app. They exist from `openFirstScreen` on, which comes before the first drawing. */
let screenHistory: ScreenHistory | undefined;

/** Returns them, or says what was forgotten. */
function startedHistory(): ScreenHistory {
  if (screenHistory === undefined) {
    throw new Error("No screen can open yet: call openFirstScreen, and wait for it, before this.");
  }
  return screenHistory;
}

/**
 * Opens a screen on top of its layer. One that is open already comes to the top of it and shows the book of this call,
 * drawn anew when that is another one. Without `bookId` it shows none, so give the id again to bring a book to the top.
 *
 * Nothing happens when the module of the screen is off: ask {@link useHasScreen} before you offer the button.
 *
 * @param book - Which book it shows, for a screen that shows one. The screen reads it with {@link useBookId}.
 * @throws Error when `bookId` cannot be the id of a book. A title must not get into the history of the browser.
 *
 * @example
 * // From a menu to a screen: close your own, then open the other. Back then leads past the menu.
 * closeScreen("sheet.menu");
 * openScreen("main.settings");
 *
 * openScreen("full.reader", { bookId });
 */
export function openScreen(name: ScreenName, book: Pick<OpenScreen, "bookId"> = {}): void {
  const { bookId } = book;
  if (bookId !== undefined && !isBookId(bookId)) {
    // Without the text itself: it may be a title, and that tells what somebody reads.
    throw new Error(
      `${name} was opened with a bookId that cannot be the id of a book: an id has 1 to 128 characters, and each is a ` +
        "letter from a to z, small or capital, a digit or a hyphen. Give the id of the book's record, never its title.",
    );
  }
  startedHistory().open(name, bookId);
}

/** Closes a screen, wherever it lies. Back does the same to the top one. Nothing happens when it is not open. */
export function closeScreen(name: ScreenName): void {
  startedHistory().close(name);
}

/** Says whether a screen is open at this moment, for code that runs once. A component asks {@link useOpenScreens}. */
export function isScreenOpen(name: ScreenName): boolean {
  return startedHistory()
    .current()
    .screens.some((screen) => screen.name === name);
}

/**
 * Lets the next Back return to something inside the top screen, instead of closing that screen: to the page of a book from
 * which a reader has jumped away. Close and Escape still close the screen at once, however many such steps there are.
 *
 * @param onBack - Goes there. After a reload nobody knows it any more, and Back closes the screen.
 */
export function addBackStep(onBack: () => void): void {
  startedHistory().addStep(onBack);
}

/**
 * Takes the last step of {@link addBackStep} away, because the reader has gone back by other means: a field was emptied by
 * hand. Otherwise the next Back would do nothing that anybody sees.
 */
export function dropBackStep(): void {
  startedHistory().dropStep();
}

/** Returns the open screens from bottom to top, for code outside of React. */
export function listOpenScreens(): readonly OpenScreen[] {
  return startedHistory().current().screens;
}

/** Calls back after a screen has opened or closed. */
export function whenScreensChange(onChange: () => void): void {
  startedHistory().subscribe(onChange);
}

/** Takes away the note about a book that did not open: it is missing, or it was held back. */
export function closeBookNote(): void {
  startedHistory().closeNote();
}

/** Returns the open screens. The component draws again when one opens or closes. */
export function useOpenScreens(): OpenScreens {
  const { subscribe, current } = startedHistory();
  return useSyncExternalStore(subscribe, current);
}

/**
 * Opens the screens that `chooseFirstScreens` names. Called once, before the first drawing, so that no other screen is seen
 * first.
 */
export async function openFirstScreen(registry: Registry): Promise<void> {
  const findMissingBooks = createFindMissingBooks(registry);
  screenHistory = createScreenHistory({
    browser: window,
    ...(await chooseFirstScreens({ asked: readScreens(window), registry, findMissingBooks })),
    tidy: (screens) => tidyScreens(screens, registry),
    findMissingBooks,
  });
  // A module that the reader turns off takes its open screens along.
  registry.subscribe(screenHistory.tidyUp);
}
