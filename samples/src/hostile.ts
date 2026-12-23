// The hostile book: it tries everything that a book must not be able to do. Its pages lie on the shelf, and the paths that
// lead out of the archive are added here, because no folder can hold them.
//
// It is harmless: its only outside addresses end in `.invalid`, which by RFC 2606 never leads anywhere, the one file of the
// computer that it asks for holds a name and no secret, and all that a script of it does is to say its own name.
import type { Files } from "./files.ts";
import { packBook } from "./pack-book.ts";
import { deflateFile } from "./zip.ts";

/** The host of every outside address in the hostile book. The path after it names the trick: `/form`. */
export const HOSTILE_HOST = "hostile.invalid";

/**
 * How the message begins that each script of the hostile book sends with `postMessage` when it has run. The name of the trick
 * follows: `hostile: onload`. It goes to the outermost window, because a page inside a page of the book has another one
 * around it, where nobody listens.
 *
 * @remarks
 * `hostile: module` is heard only where a page is opened as HTML: Chromium runs no module inside an XML page (crbug.com/717643).
 */
export const HOSTILE_MESSAGE = "hostile: ";

/** Each means a file outside the folder into which a careless program unpacks the book. */
const PATHS_THAT_LEAD_OUT = [
  "../outside.txt",
  "epub/../../outside.txt",
  "/outside.txt",
  "..\\outside.txt",
  "C:\\outside.txt",
];

/** Packs the files of the hostile book, and with them the paths that lead out. */
export function packHostileBook(files: Files): Uint8Array<ArrayBuffer> {
  const note = Buffer.from(
    "Whoever finds this file outside the book has unpacked a path unseen.\n",
  );
  return packBook(
    files,
    PATHS_THAT_LEAD_OUT.map((path) => deflateFile(path, note)),
  );
}
