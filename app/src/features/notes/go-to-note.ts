// The way from a note to its place in the book.
import type { KeptNote } from "@app/core/notes";
import { closeScreen } from "../../shell/layers/index.ts";
import { openAt } from "../../shell/reading/index.ts";

/** Goes there. The sheets over the page close; the page of all notes stays below, so that Back returns to it. */
export function goToNote({ bookId, from }: KeptNote): void {
  closeScreen("sheet.note");
  closeScreen("sheet.notes");
  openAt(bookId, from);
}
