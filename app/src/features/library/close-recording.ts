// Closes an open recording for the shelf. A file of its own, loaded when it is needed: it brings the player, and the shelf has to
// come without that.
import { openSound } from "@app/engines/player";

/** Closes the recording of a book, if it is open. */
export function closeRecording(bookId: string): void {
  if (openSound.current()?.about.bookId === bookId) openSound.replace();
}
