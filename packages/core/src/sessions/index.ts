// The door of core.sessions, imported as "@app/core/sessions". What others may use is named here, one by one.
export {
  BOOK_NUMBER,
  bookNumberFrom,
  isBookNumber,
  renameInFact,
  renameInSession,
  withKnownBooks,
} from "./book-numbers.ts";
export type { BookNumber, NameOfBook } from "./book-numbers.ts";
export { BY_HAND, isByHand, knowsHour } from "./by-hand.ts";
export { endsChapter, hasChapters } from "./chapters.ts";
export { findEntryAt, measureEntries } from "./entries.ts";
export { continueSession, endSession } from "./continue-session.ts";
export type { NextStep, Seen, SessionProgress } from "./continue-session.ts";
export { coreSessions } from "./module.ts";
export { localTimeOf } from "./moment.ts";
export type { LocalTime, Moment } from "./moment.ts";
export { startAnew, startSession, toRecord } from "./running-session.ts";
export type { RunningSession, SessionRecord, SessionStart } from "./running-session.ts";
export { factOf, RECORDED_EVENTS } from "./recorded-events.ts";
export type { RecordedEvent } from "./recorded-events.ts";
export { FACT, OPEN_SESSION, SESSION } from "./records.ts";
export type { Fact } from "./records.ts";
export { canBeReadIn, FIRST_WORDS_PER_MINUTE, learnSpeed } from "./speed.ts";
export { countWordsBetween, lengthsOf, measureBook } from "./text-length.ts";
export type { TextLength } from "./text-length.ts";
export { measureLeft, secondsToRead } from "./time-left.ts";
export type { TextLeft } from "./time-left.ts";
export { HAND_MINUTES, writeByHand } from "./write-by-hand.ts";
export type { HandTime } from "./write-by-hand.ts";
