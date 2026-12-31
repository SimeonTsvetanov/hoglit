// The door of core.library, imported as "@app/core/library". What others may use is named here, one by one.
export {
  colourOf,
  contrastOf,
  LEAST_CONTRAST,
  makeReadable,
  readHex,
  toneOf,
  writeHex,
} from "./colours.ts";
export type { Rgb, Tone } from "./colours.ts";
export { describeBook } from "./describe-book.ts";
export type { BookDescription, SelfDescription } from "./describe-book.ts";
export { hasFixedPages } from "./fixed-formats.ts";
export { HIGHLIGHT_COLOURS, highlightOn, MARK_TONES } from "./highlight-colours.ts";
export type { HighlightColour } from "./highlight-colours.ts";
export { coreLibrary } from "./module.ts";
export { OWN_FONT } from "./own-fonts.ts";
export type { OwnFont, OwnFontFile } from "./own-fonts.ts";
export { findShelfNamed, newestShelfFirst, withBook, withoutBook } from "./own-shelves.ts";
export { idOfPair, OWN_PAGE_COLOURS, readPairId } from "./own-page-colours.ts";
export type { OwnPageColours, PairId } from "./own-page-colours.ts";
export { nearestReadable } from "./page-tones.ts";
export type { PageTones } from "./page-tones.ts";
export { pickBooks, READING_TIMES } from "./pick-book.ts";
export type { OfferedBook, ReadingTime } from "./pick-book.ts";
export { PLAYBACK_SPEED } from "./playback-speed.ts";
export type { PlaybackSpeed } from "./playback-speed.ts";
export { RECORDING_SOUND } from "./sound-of-recording.ts";
export type { KeptRecordingSound } from "./sound-of-recording.ts";
export { READING_VOICE } from "./reading-voice.ts";
export type { ReadingVoice } from "./reading-voice.ts";
export {
  changeSettings,
  READER_SETTINGS_ID,
  READING_SETTINGS,
  settingsOfOneBook,
  settleSettings,
} from "./reading-settings.ts";
export type { ReadingSettings } from "./reading-settings.ts";
export {
  BOOK,
  EDITION,
  FILE,
  LONGEST_SHELF_NAME,
  MOST_PAWS,
  OWN_SHELF,
  YEAR_GOAL,
} from "./records.ts";
export type { Book, Opinion, OriginalFile, OwnShelf, PaperBook, Series, Wish } from "./records.ts";
export { createShelfSearch } from "./shelf-search.ts";
export type { ShelfSearch } from "./shelf-search.ts";
export { shelfByLastUse, shelfByTitle } from "./shelf.ts";
export { inOrderOfWishes, moveWish, placeAtEnd, shelfOf } from "./shelves.ts";
export type { ShelfName } from "./shelves.ts";
