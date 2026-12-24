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
  /** The file of a book, or what is packed in it, is over a limit of its format. */
  READER_FILE_TOO_LARGE: "core.contracts",
  /** The device refuses to store anything. */
  STORAGE_BLOCKED: "platform.storage",
  /** No space is left. What was stored before is unchanged. */
  STORAGE_FULL: "platform.storage",
  /** A file that the reader gave was moved, changed or deleted before all of it was read. */
  FILE_NOT_READ: "platform.files",
  /** A folder was dropped. The app takes only files. */
  FOLDER_NOT_TAKEN: "platform.files",
  /** What was dropped is a link, a text or a picture from a page. */
  NO_FILE_DROPPED: "platform.files",
  /** The app itself did not open. Its words stand in the page from the start (app/build/start-note.ts). */
  APP_NOT_STARTED: "shell.layers",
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
  /** The texts of a language could not be loaded. */
  WORDS_NOT_LOADED: "shell.words",
} as const satisfies Readonly<Record<Uppercase<string>, ModuleId<Exclude<LayerName, "edge">>>>;

/** Names one failure. An unknown code does not compile. */
export type ErrorCode = keyof typeof ERROR_CODES;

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
