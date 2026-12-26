// A book was finished: the hedgehog remembers it for the moment at which the book is put back, and what is drawn reads anew.
import { noteFinished } from "./feasts/finished-now.ts";
import { tellCompanions } from "./tell-companions.ts";

/** Hears `book.finished`. */
export async function hearFinished(): Promise<void> {
  noteFinished();
  await tellCompanions();
}
