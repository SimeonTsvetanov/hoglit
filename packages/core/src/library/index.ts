// The door of core.library, imported as "@app/core/library". What others may use is named here, one by one.
export { describeBook } from "./describe-book.ts";
export type { BookDescription, SelfDescription } from "./describe-book.ts";
export { coreLibrary } from "./module.ts";
export { PLAYBACK_SPEED } from "./playback-speed.ts";
export type { PlaybackSpeed } from "./playback-speed.ts";
export {
  changeSettings,
  READER_SETTINGS_ID,
  READING_SETTINGS,
  settingsOfOneBook,
  settleSettings,
} from "./reading-settings.ts";
export type { ReadingSettings } from "./reading-settings.ts";
export { BOOK, EDITION, FILE } from "./records.ts";
export type { Book, OriginalFile, Series } from "./records.ts";
export { createShelfSearch } from "./shelf-search.ts";
export type { ShelfSearch } from "./shelf-search.ts";
export { shelfByLastUse, shelfByTitle } from "./shelf.ts";
