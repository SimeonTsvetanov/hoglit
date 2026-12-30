// The way to a place in a book, from any screen: a note, a word, a hit of a search.
import type { Locator } from "@app/core/contracts";
import { openScreen } from "../layers/index.ts";
import { currentBook } from "./open-book.ts";

/** Where the next opening of a book leads. */
let wanted: { readonly bookId: string; readonly place: Locator } | undefined;

/** Goes to a second of the recording that is open. It returns `false` when another one is open, or none. */
type GoInRecording = (bookId: string, seconds: number) => boolean;

let goInRecording: GoInRecording = () => false;

/** Says how to go to a place in the open recording. Only for the module that plays it. */
export function leadInRecording(go: GoInRecording): void {
  goInRecording = go;
}

/** Leads to a place in a book: on its open page, in the recording that is open, or by opening it there. */
export function openAt(bookId: string, place: Locator): void {
  if (place.secondsBefore !== undefined) {
    if (!goInRecording(bookId, place.secondsBefore)) wanted = { bookId, place };
    openScreen("full.player", { bookId });
    return;
  }
  const book = currentBook(bookId);
  if (book !== undefined) {
    book.goTo(place);
    return;
  }
  wanted = { bookId, place };
  openScreen("full.reader", { bookId });
}

/** Returns where the book was asked to open, once. Only for the module that shows it. */
export function takeWantedPlace(bookId: string): Locator | undefined {
  const place = wanted?.bookId === bookId ? wanted.place : undefined;
  wanted = undefined;
  return place;
}
