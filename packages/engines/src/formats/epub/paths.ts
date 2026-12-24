// The addresses in a book: from what a file of the book writes to the path in its archive.

/** "https:", "data:", "file:" and the like. Such an address leads out of the book. */
const SCHEME = /^[a-z][a-z\d+.-]*:/i;

/**
 * Turns an address written in one file of a book into the path of another file in the archive.
 *
 * @param from - The path of the file in which it is written: `OEBPS/package.opf`.
 * @param address - As it is written: `text/chapter%201.xhtml#start`. The part behind "#" is left out.
 * @returns `OEBPS/text/chapter 1.xhtml`, or `undefined` when the address leads out of the book.
 */
export function resolvePath(from: string, address: string): string | undefined {
  const written = address.trim();
  if (SCHEME.test(written) || written.startsWith("//")) return undefined;
  const path = decodeAddress(written.replace(/[?#].*$/s, ""));
  // Like a browser: "/" begins at the root of the archive, and ".." above it stays there.
  const folders = path.startsWith("/") ? [] : from.split("/").slice(0, -1);
  for (const part of path.split("/")) {
    if (part === "..") folders.pop();
    else if (part !== "" && part !== ".") folders.push(part);
  }
  return folders.join("/");
}

function decodeAddress(address: string): string {
  try {
    return decodeURIComponent(address);
  } catch {
    return address; // because it throws for a "%" that is only a character, as in "100%.xhtml"
  }
}

/**
 * Writes a path so that two are the same when a book means the same file by them: in other capitals, with "й" as one character
 * or as two, or with "%20" for a space.
 */
export function loosenPath(path: string): string {
  return decodeAddress(path).normalize("NFC").toLowerCase();
}

/**
 * An address and the path of its file may have this many characters together. No honest book comes near. A hostile chapter can
 * have a million addresses, and each is joined with its path.
 */
const MOST_CHARACTERS = 1000;

/** Where an address inside the book leads. */
export interface BookAddress {
  /** The path of the file in the archive, as {@link resolvePath} gives it. */
  readonly path: string;
  /** The id of the element in it, or empty for the beginning of the file. */
  readonly id: string;
}

/**
 * Turns the address of a link into the file and the element that it means.
 *
 * @param from - The path of the file in which it is written. An address like `#note` means this same file.
 * @returns `undefined` when the address leads out of the book, or is longer than any of an honest one.
 */
export function resolveAddress(from: string, address: string): BookAddress | undefined {
  if (from.length + address.length > MOST_CHARACTERS) return undefined;
  const written = address.trim();
  const path = written.startsWith("#") ? from : resolvePath(from, written);
  const start = written.indexOf("#");
  if (path === undefined) return undefined;
  return { path, id: start === -1 ? "" : decodeAddress(written.slice(start + 1)) };
}
