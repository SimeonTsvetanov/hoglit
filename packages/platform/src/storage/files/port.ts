// The port for files beside the records: any file that has to stay on the device, such as a book, a cover or a font.
import { type BookFile, definePort, type Port, type Result } from "@app/core/contracts";

/** A file that lies on the device, whole. */
export interface StoredFile {
  /**
   * The SHA-256 of all its bytes, as 64 small hexadecimal characters. It is the name of the file here: the same bytes have
   * the same one, whatever the file is called elsewhere.
   */
  readonly fingerprint: string;
  /** Its size. */
  readonly bytes: number;
}

/**
 * A file whose bytes the browser holds as a `Blob`: a stored one, or one that `fileOfBlob` made. As a `BookFile` it can be
 * handed to an engine as it is. Reading brings only the part that is asked for into memory, and that part belongs to who
 * asked for it.
 */
export interface BlobFile extends BookFile {
  /**
   * The same bytes for the browser itself, such as for `URL.createObjectURL`. The type of a stored one is empty,
   * because only its owner knows it: `blob.slice(0, blob.size, "image/jpeg")` has one, and copies nothing.
   */
  readonly blob: Blob;
}

/** A stored file that was opened. As a `BookFile` it can be handed to an engine as it is. */
export interface OpenedFile extends BookFile {
  /** As in a `BlobFile`. Missing for a file that stays in the folder of the reader: that one has its `place`. */
  readonly blob: Blob | undefined;
}

/**
 * Keeps files on the device, each once under its fingerprint. What a file is, and who still needs it, stands in records:
 * the file is written before the record that names it, and removed after it.
 *
 * Between the two steps no record names the file, and another window could take it for one that nobody needs. So whoever
 * keeps or removes a file holds a lock of the browser until the records are written, and whoever looks for files that nobody
 * needs asks for the same one. For books it is the one lock of the imports (docs/adr/001-what-a-reader-keeps.md, "Two
 * windows, and a crash at any moment"). Then no record names a file that is not there.
 *
 * @remarks
 * What the reader can meet is a failed `Result`: `STORAGE_FULL`, or `STORAGE_BLOCKED` when the browser has no place for
 * files, as some private windows. A mistake of the caller rejects: a text that is no fingerprint.
 */
export interface StoredFilesPort {
  /**
   * Copies a file onto the device, 4 MB at a time, and takes its fingerprint on the way. When these bytes are there already,
   * the answer is the same, and the second copy is removed at once. While it is made it needs its room too: without that the
   * answer is `STORAGE_FULL`.
   *
   * @remarks
   * It answers only when every byte is written down; a file under its fingerprint is always a whole one. After a failure
   * nothing of the file is left, or what is left waits for `removeUnfinished`.
   *
   * @param source - The file to copy, which stays where it is. One with a `place` may not be copied at all: a body that can
   * read from there only takes its fingerprint and remembers the place. `fileOfBlob` makes one from a `Blob`. When it cannot be read
   * to its end, the answer is its own failure; when its size is not true, `STORAGE_BLOCKED`.
   */
  readonly keep: (source: BookFile) => Promise<Result<StoredFile>>;

  /** Opens a stored file. The value is `undefined` when there is none, or none any more in the folder of the reader. */
  readonly open: (fingerprint: string) => Promise<Result<OpenedFile | undefined>>;

  /**
   * Removes a file, and its space is free. One in the folder of the reader stays there, and only its place is forgotten. Removing one that is not there is fine. Two records can name the same file,
   * such as two books with one cover: ask here only when none does any more, and only while you hold the lock that its
   * keeper holds. No other window is then between `keep` and its record.
   */
  readonly remove: (fingerprint: string) => Promise<Result<void>>;

  /** Lists every whole file, in no promised order. */
  readonly list: () => Promise<Result<readonly StoredFile[]>>;

  /**
   * Removes what is left of files whose copying was cut off, as when the app was closed in the middle. While any window of
   * the app is copying a file it does nothing, because it could not tell the two apart; the next call then does it.
   */
  readonly removeUnfinished: () => Promise<Result<void>>;

  /**
   * Counts the bytes that all files use, unfinished ones too, but none in the folder of the reader.
   *
   * There is no call for the free space, because nobody knows it: some browsers name the same number whatever is free. Try
   * to keep the file, and take a "no" well.
   */
  readonly countBytes: () => Promise<Result<number>>;

  /**
   * Tells whether the browser has promised to keep files and records until the reader removes them. Without the promise
   * it may delete everything when the device runs out of space. `false` also where a browser cannot be asked.
   */
  readonly isPersistent: () => Promise<boolean>;

  /**
   * Asks the browser for that promise and hands on its answer. Some browsers show the reader a question, so ask seldom and
   * at a moment that explains it. `false` also where a browser cannot be asked.
   */
  readonly askToPersist: () => Promise<boolean>;
}

/**
 * The port for files. A module that names `platform.storage` in its needs gets the body with `context.bodyOf`.
 *
 * @example
 * const files = context.bodyOf(storedFilesPort);
 * // The caller holds the lock from before this line until the record is written.
 * const kept = await files.keep(givenFile);
 * if (!kept.ok) return kept;
 * // Only now the record that names the file:
 * await context.bodyOf(storagePort).change(FILE, kept.value.fingerprint, () => ({ bytes: kept.value.bytes }));
 */
export const storedFilesPort: Port<StoredFilesPort> = definePort("platform.storage");

/** A place for copies that can also take the fingerprint of a file and keep nothing, which the body with a folder of the reader needs. */
export interface MeasuringFiles extends StoredFilesPort {
  readonly measure: (source: BookFile) => Promise<Result<StoredFile>>;
}
