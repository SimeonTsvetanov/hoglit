// Which note the sheet shows. The address of a screen names no note, so it is remembered here until the app closes.
import { openScreen } from "../../shell/layers/index.ts";

let chosen: string | undefined;

/** Opens the sheet of one note. */
export function openNote(noteId: string, bookId: string): void {
  chosen = noteId;
  openScreen("sheet.note", { bookId });
}

/** Returns the id of the note that was opened last. `undefined` after a new start, for a sheet that the history brings back. */
export const chosenNote = (): string | undefined => chosen;
