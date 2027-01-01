// Every failure a reader can meet: its code, the module it belongs to and where its words are. A bug has no code; it is
// thrown (result.ts says which is which).
import type { LayerName, ModuleId } from "./layers.ts";

/**
 * The failure codes, each with the module that can fail.
 *
 * @remarks
 * The word files of that module, `words/<language>.json` in its folder, hold the sentence the reader sees and the next
 * step; `scripts/words/error-words.test.ts` fails when one is missing. A server module cannot be named: a code the
 * server answers with belongs to the module of the app that receives it.
 */
export const ERROR_CODES = {
  /** The stored record does not have the form its kind describes. */
  RECORD_DAMAGED: "core.contracts",
  /** A newer version of the app wrote the record. */
  RECORD_NEWER: "core.contracts",
  /** The file of a book is broken or not whole. Every engine that opens a format answers with this code and the next two. */
  READER_FILE_DAMAGED: "core.contracts",
  /** A shop has locked the book (DRM), so that only its own program can open it. */
  READER_FILE_LOCKED: "core.contracts",
  /** The file of a book asks for a password. */
  READER_FILE_PASSWORD: "core.contracts",
  /** The archive holds no book, or it is packed in a way that the app does not know. */
  READER_FILE_NOT_UNPACKED: "core.contracts",
  /** The file of a book, or what is packed in it, is over a limit of its format. */
  READER_FILE_TOO_LARGE: "core.contracts",
  /** The device refuses to store anything. */
  STORAGE_BLOCKED: "platform.storage",
  /** No space is left. What was stored before is unchanged. */
  STORAGE_FULL: "platform.storage",
  /** A file that the reader gave was moved, changed or deleted before all of it was read. */
  FILE_NOT_READ: "platform.files",
  FILE_NOT_SAVED: "platform.files",
  /** A folder was dropped. The app takes only files. */
  FOLDER_NOT_TAKEN: "platform.files",
  /** What was dropped is a link, a text or a picture from a page. */
  NO_FILE_DROPPED: "platform.files",
  /** No answer came from the server: there is no connection, or it stands still. */
  SERVER_NOT_REACHED: "platform.net",
  /** The server says that it has too much to do, or that something in it failed. */
  SERVER_BUSY: "platform.net",
  /** Google gave no proof, or not to this window. */
  SIGN_IN_FAILED: "platform.identity",
  /** The phone has no Google account, or none of the services of Google. */
  SIGN_IN_IMPOSSIBLE: "platform.identity",
  /** As many readers have a profile as the server takes for now. */
  SIGN_IN_NOT_OPEN: "platform.profile",
  /** A new profile needs the invitation for now, and what was written is not it. */
  SIGN_IN_INVITED_ONLY: "platform.profile",
  /** The server no longer knows this device: it was signed out from another one, or was not used for long. */
  SIGN_IN_ENDED: "platform.profile",
  /** The reader has sent more than anybody can read. */
  PROFILE_FULL: "platform.profile",
  /** There is nothing in the file. */
  FILE_EMPTY: "shell.import",
  /** A format that the app will not open, such as a DjVu. */
  FORMAT_NOT_TAKEN: "shell.import",
  /** An old file of Excel or PowerPoint, which begins like one of Word, or a document from before Word 97. */
  FORMAT_OLD_OFFICE: "engine.office",
  /** The device is full, so this file is not on the shelf. */
  NO_SPACE_FOR_BOOK: "shell.import",
  /** The app was closed in the middle of an import, and these files have to be added again. */
  BOOKS_NOT_ARRIVED: "shell.import",
  /** A reading font is not on the device yet, and there is no connection to fetch it. The page keeps its letters. */
  FONT_NOT_LOADED: "feature.reader",
  /** What the reader gave as a font is none, or it is broken. */
  FONT_NOT_TAKEN: "feature.reader",
  /** The part of the app that reads the files of fonts did not load. */
  FONT_READER_NOT_LOADED: "feature.reader",
  /** The files of a font that the reader has added are not on the device any more. */
  OWN_FONT_GONE: "feature.reader",
  /** The book stays on the shelf, because a window has it open. */
  BOOK_STILL_OPEN: "feature.library",
  /** The book stays on the shelf, because of a mistake of ours. */
  BOOK_NOT_REMOVED: "feature.library",
  /** The file with the licences of others' work is neither on this device nor reachable. */
  LICENCES_NOT_LOADED: "feature.help",
  /** The browser cannot play the sound of a recording, or its file has gone. */
  SOUND_NOT_PLAYED: "feature.player",
  /** The voice of the device stopped in the middle of a book. */
  VOICE_FAILED: "feature.readaloud",
  /** The device has no voice for the language of the text. */
  NO_VOICE: "feature.readaloud",
  /** The same, but the app has voices of its own for that language, and they are not on the device yet. */
  VOICES_NOT_HERE: "feature.readaloud",
  /** The device has no room for our own voices, or the browser keeps nothing for this page. */
  VOICES_NOT_KEPT: "feature.readaloud",
  /** A file of our own voices is not the one that this version of the app wants. */
  VOICES_CHANGED: "feature.readaloud",
  /** What the reader gave as a dictionary is none that the app can read, or it is broken. */
  DICTIONARY_NOT_TAKEN: "feature.lookup",
  /** A dictionary on the device cannot be read any more, or its file has gone. */
  DICTIONARY_DAMAGED: "feature.lookup",
  /** The dictionary of ours did not come: there is no connection. */
  DICTIONARY_NOT_LOADED: "feature.lookup",
  /** What the reader gave as a backup is another file. */
  BACKUP_UNKNOWN: "feature.backup",
  /** The backup is not whole, or another program has changed it. */
  BACKUP_DAMAGED: "feature.backup",
  /** A newer version of the app has made the backup, in a form that this one does not know. */
  BACKUP_NEWER: "feature.backup",
  /** The app itself did not open. Its words stand in the page from the start (app/build/start-note.ts). */
  APP_NOT_STARTED: "shell.layers",
  /** There is no connection, and this page beside the app was never opened here before (app/build/not-kept-note.ts). */
  PAGE_NOT_KEPT: "shell.layers",
  /** A part of a screen could not be loaded or drawn. */
  PART_NOT_SHOWN: "shell.layers",
  /** No engine of this build knows the content of the file. */
  FORMAT_UNKNOWN: "shell.registry",
  /** An engine knows the file, and a switch keeps it off. */
  FORMAT_OFF: "shell.registry",
  /** The engine that knows the file could not be loaded. */
  ENGINE_NOT_LOADED: "shell.registry",
  /** An open session that a killed app has left cannot be read, and was removed. */
  SESSION_DAMAGED: "shell.recorder",
  /** The history was not deleted: an import holds the shelf, in this window or in another one. */
  BOOKS_ARRIVING: "shell.recorder",
  /** The history was not deleted, because of a mistake of ours. */
  HISTORY_NOT_DELETED: "shell.recorder",
  /** The texts of a language could not be loaded. */
  WORDS_NOT_LOADED: "shell.words",
} as const satisfies Readonly<Record<Uppercase<string>, ModuleId<Exclude<LayerName, "edge">>>>;

/** Names one failure. An unknown code does not compile. */
export type ErrorCode = keyof typeof ERROR_CODES;

/**
 * What a sentence can have to say besides its words. In the texts it stands as its name in braces, such as `{format}`, and
 * the screen writes it in the reader's language.
 */
export interface SentenceValues {
  /** The name of a format, such as "PDF". It is the same in every language. */
  readonly format: string;
  /** The names of files. */
  readonly names: readonly string[];
  /** How many bytes a file needs. */
  readonly needed: number;
  /** How many bytes the app uses. */
  readonly used: number;
}

/**
 * The codes whose words cannot do without a value, each with the names of its values.
 *
 * @remarks
 * The compiler then asks whoever makes such a failure for them. `scripts/words/error-words.test.ts` fails when a text lacks
 * the braces of one, in any language, or has others.
 */
export const VALUES_IN_WORDS = {
  FORMAT_NOT_TAKEN: ["format"],
  NO_SPACE_FOR_BOOK: ["needed", "used"],
  BOOKS_NOT_ARRIVED: ["names"],
  FONT_NOT_TAKEN: ["names"],
  DICTIONARY_NOT_TAKEN: ["names"],
} as const satisfies Readonly<Partial<Record<ErrorCode, readonly (keyof SentenceValues)[]>>>;

/** Names a failure whose words need a value. */
export type ErrorCodeWithValues = keyof typeof VALUES_IN_WORDS;

/** Names a failure whose words say all there is to say. */
export type PlainErrorCode = Exclude<ErrorCode, ErrorCodeWithValues>;

/** The languages of the app's own texts, not of the books. Every module has one word file for each. */
export const APP_LANGUAGES = ["en", "bg"] as const;

/** One language of the app's own texts. */
export type AppLanguage = (typeof APP_LANGUAGES)[number];

/** The two word keys of a failure. */
interface ErrorWordKeys {
  /** `error.<CODE>.sentence`: what happened. */
  readonly sentence: string;
  /** `error.<CODE>.nextStep`: what the reader can do now. */
  readonly nextStep: string;
}

/** Returns the word keys of a failure, to look up in the word files of the module that `ERROR_CODES` names. */
export function errorWordKeys(code: ErrorCode): ErrorWordKeys {
  return { sentence: `error.${code}.sentence`, nextStep: `error.${code}.nextStep` };
}
