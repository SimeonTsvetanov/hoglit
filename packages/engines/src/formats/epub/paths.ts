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
    return address; // because it throws for a "%" that is only a sign, as in "100%.xhtml"
  }
}
