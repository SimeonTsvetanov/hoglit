// Which book the sheet shows. The address of a screen names none, so it is remembered here until the app closes.
import { openScreen } from "../../shell/layers/index.ts";
import type { FreeBook } from "./free-book.ts";

let chosen: FreeBook | undefined;

/** Opens the sheet of a book. */
export function openFreeBook(book: FreeBook): void {
  chosen = book;
  openScreen("sheet.free-book");
}

/** Returns the book that was chosen last. */
export const chosenBook = (): FreeBook | undefined => chosen;
