// Fetches the converter when it is needed: it is large, and most days nobody converts a book.
import type { convertBook, findPossible } from "./convert-book.ts";
import type { convertSound, findSoundTargets } from "./sound/make-sound.ts";

/** What converts books with pages. */
export interface Converter {
  readonly convertBook: typeof convertBook;
  readonly findPossible: typeof findPossible;
}

/** What converts recordings. */
export interface SoundConverter {
  readonly convertSound: typeof convertSound;
  readonly findSoundTargets: typeof findSoundTargets;
}

/** Loads what converts books with pages. */
export const loadConverter = (): Promise<Converter> => import("./convert-book.ts");

/** Loads what converts recordings. */
export const loadSoundConverter = (): Promise<SoundConverter> => import("./sound/make-sound.ts");
