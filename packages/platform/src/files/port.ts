// Files as they reach the app: the reader picks them, drops them on the window, or another app hands them over.
import {
  type BookFile,
  definePort,
  type Failure,
  type Port,
  type Result,
} from "@app/core/contracts";

/**
 * A file that was handed to the app. It is a `BookFile`, so its bytes stay on the disk until somebody reads a part of them.
 * When it is moved or changed meanwhile, `read` answers with `FILE_NOT_READ`.
 */
export interface GivenFile extends BookFile {
  /** Its name with the ending, such as "walden.epub". Names lie: what is in the file decides what it is. */
  readonly name: string;
  /** As in a `NamedFile`: which files of the folder for books lie together. */
  readonly folder?: string | undefined;
}

/** Something handed over that is no file the app can take, and why. */
export interface RefusedItem {
  /** Its name, such as that of a folder. Empty for what has none: a link, a text, a picture from a page. */
  readonly name: string;
  /** `FOLDER_NOT_TAKEN`, `NO_FILE_DROPPED`, or `FILE_NOT_READ` when the device names a file and does not give it. */
  readonly error: Failure;
}

/** All that was handed over at once. It holds at least one file or one refused item. */
export interface Delivery {
  /**
   * How it came. `"shareIn"`: another app has shared it with ours. `"openWith"`: the reader has opened it with ours. `"pick"`:
   * a screen has handed over what was picked there.
   */
  readonly way: "drop" | "shareIn" | "openWith" | "pick";
  /** In the order in which the device gives them. */
  readonly files: readonly GivenFile[];
  readonly refused: readonly RefusedItem[];
  /**
   * The reader may know nothing of it, because any page on the web can send a file this way. Ask before anything is added, and
   * call `done` also when the answer is no.
   */
  readonly isUnproven?: boolean | undefined;
  /**
   * The app has found it by itself, such as what is new in the folder at a start: the reader is about to do something else, so
   * nothing may stand in the way.
   */
  readonly isUnasked?: boolean | undefined;
  /**
   * To be called after each book with the files that need not come again: it is on the shelf, or refused for what it is. The
   * body gives all others again, such as those behind a Stop, also after the app was ended in the middle.
   */
  readonly settle?: ((files: readonly GivenFile[]) => void) | undefined;
  /** To be called once, when nothing of it is on its way any more. */
  readonly done?: (() => void) | undefined;
}

/** A file of the app that the reader wants to have elsewhere. */
export interface OutgoingFile {
  /** The name that is suggested, with its ending. */
  readonly name: string;
  /**
   * Its type says what it is, such as `text/markdown`. A `BookFile` is for what the page has no `Blob` of, such as a file in a folder
   * of the reader: a device that writes piece by piece never has all of it in memory.
   */
  readonly content: Blob | (BookFile & { readonly type: string });
}

/** The part of the app that takes what the reader did not pick in the file window. */
export interface FileReceiver {
  /** Gets each delivery. */
  readonly receive: (delivery: Delivery) => void;
  /** Hears `true` when something is held over the window, and `false` when it has left or was let go. Never twice the same. */
  readonly hover: (isOver: boolean) => void;
}

/**
 * Brings files into the app, and lets one out to where the reader wants it. It sends nothing anywhere and keeps nothing: that is the work of `shell.import`. Every body
 * keeps the promises of the kit, `test/kit.ts`.
 *
 * @example
 * const files = context.bodyOf(filesPort);
 * <button onClick={() => void files.pick({ several: true }).then(addBooks)}>…</button>
 * useEffect(() => files.receiveWith({ receive: showAnswers, hover: setHovered }), [files]);
 */
export interface FilesPort {
  /**
   * Opens the file window of the system and answers with what the reader chose, or with an empty list when they closed it:
   * no choice is an answer, not a failure. While the window is open, a second call answers with an empty list at once, so
   * a double tap opens one window.
   *
   * @param options - `several`: whether more than one file may be chosen.
   * @throws Error, as a rejection, when the system does not let the app open the window. In a browser only a tap may do it,
   * so call this directly in the handler of one, before anything is awaited.
   */
  readonly pick: (options: { readonly several: boolean }) => Promise<readonly GivenFile[]>;
  /**
   * Makes this the receiver of all deliveries, until the returned function ends it. Of several receivers only the newest
   * is asked, so that no file is added twice; when it ends, the one before it is asked again.
   *
   * While there is none, a drop is turned away. It never opens anything in the place of the app, receiver or not. What is
   * dropped on a text field that takes it, such as a word, belongs to the field and is no delivery. Everything else that comes
   * while there is no receiver waits for the first one.
   */
  readonly receiveWith: (receiver: FileReceiver) => () => void;
  /** Gives what was picked or found on one screen to the receiver, which may be another one. */
  readonly handOver: (given: Omit<Delivery, "way">) => void;
  /**
   * Saves a file where the reader wants it. Call it directly in the handler of a tap, as `pick`.
   *
   * @returns Whether it was saved: `false` when the reader has closed the window that asks for the place. A browser asks nothing and
   * puts it among the downloads. `FILE_NOT_SAVED` when the device is full or the place is gone.
   */
  readonly save: (file: OutgoingFile) => Promise<Result<boolean>>;
  /**
   * Hands a few words to another app, which the reader chooses in a window of the system. Call it directly in the handler of a
   * tap. Missing where the device has no such window.
   */
  readonly shareText?: (text: string) => Promise<void>;
  /** The folder for books. Missing where the app cannot have one: a browser lets no page read a folder for good. */
  readonly folder?: BookFolder | undefined;
}

/**
 * A folder of the device that the reader has chosen for books. What lies there belongs to the reader: the app reads it, puts
 * into it the copy of a file that the reader adds, and never changes or removes anything. The system remembers the choice until
 * the reader takes it back or removes the app.
 */
export interface BookFolder {
  /** The name of the chosen folder; `undefined` when there is none, or when it is gone. */
  readonly name: () => Promise<string | undefined>;
  /**
   * Lets the reader choose a folder in a window of the system, in the place of the one before.
   *
   * @returns Whether one was chosen. Closing the window is an answer and changes nothing.
   */
  readonly choose: () => Promise<boolean>;
  /** Gives the folder back to the system: the app cannot read it any more. Its files stay as they are. */
  readonly leave: () => Promise<void>;
  /**
   * Finds the files that could be books and are new, those in folders inside it too. Each has its `place`. What was found
   * before and is settled does not come again, whatever became of it, so nothing that the reader has taken off the shelf comes
   * back by itself. After `choose` everything is new.
   */
  readonly findNew: () => Promise<FoundFiles>;
  /**
   * Lets the reader pick files in a window of the system and copies them into the folder, so that they are read from there
   * as everything else in it. A file that lies there already is not copied again. Call it only while there is a folder.
   *
   * @param notice - What the device says while it copies, in the language of the reader.
   * @returns The picked files as they lie in the folder, whatever their ending. Empty when the window was closed.
   */
  readonly add: (notice: string) => Promise<FoundFiles>;
}

/**
 * What is new in the folder for books. A file counts as new until it is settled. One at which the app has ended again and again
 * is refused: it would end it at every start.
 */
export interface FoundFiles extends Omit<Delivery, "way"> {
  readonly settle: (files: readonly GivenFile[]) => void;
  readonly done: () => void;
}

/** Stands for the files that reach the app: a composition root binds a body to it. */
export const filesPort: Port<FilesPort> = definePort("platform.files");
