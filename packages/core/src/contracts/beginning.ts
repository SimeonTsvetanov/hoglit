// What the first bytes of a file say, for the manifests of the format engines (`opens.knows` in module.ts): they are loaded with the
// first screen, so they need something small.
import type { Bytes } from "./book-file.ts";

const ZIP_MARK = "PK\x03\x04";
/** The length of what stands before the name of a file in a ZIP. */
const ZIP_HEADER = 30;

/** Returns bytes as a text in which each is the character with its number, so that patterns can be looked for. */
export function charactersOf(bytes: Bytes): string {
  let text = "";
  // In pieces, because a browser takes only so many arguments at once.
  for (let at = 0; at < bytes.length; at += 1024) {
    text += String.fromCharCode(...bytes.subarray(at, at + 1024));
  }
  return text;
}

/**
 * Returns the name of the first file in a ZIP that is not a folder. Empty for what is no ZIP.
 *
 * @param beginning - The first bytes of the file, from {@link charactersOf}.
 */
export function firstNameInZip(beginning: string): string {
  let at = 0;
  while (beginning.startsWith(ZIP_MARK, at)) {
    const lengthAt = (place: number): number =>
      beginning.charCodeAt(at + place) + 256 * beginning.charCodeAt(at + place + 1);
    const name = beginning.slice(at + ZIP_HEADER, at + ZIP_HEADER + lengthAt(26));
    if (!name.endsWith("/")) return name;
    // A folder has no bytes of its own, so the next file begins right behind its name.
    at += ZIP_HEADER + lengthAt(26) + lengthAt(28);
  }
  return "";
}
