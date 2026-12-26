// Tells a comic by its first bytes: an archive whose first file is a page, which is a picture, or the note that many programs put before
// the pages. It stands in the manifest, so every reader loads it with the first screen.
import { type Bytes, charactersOf, firstNameInZip } from "@app/core/contracts";

const FIRST_FILE = /\.(?:avif|gif|jpe?g|png|webp)$|(?:^|\/)ComicInfo\.xml$/i;

/** Says whether a file is a comic in a ZIP (CBZ) or in a tar (CBT), whatever its name. */
export function knowsComic(firstBytes: Bytes): boolean {
  const beginning = charactersOf(firstBytes);
  return FIRST_FILE.test(firstNameInZip(beginning)) || FIRST_FILE.test(firstNameInTar(beginning));
}

/** A tar has its mark at byte 257. It begins with the name of its first file, filled up with zeros; a folder has no bytes behind it. */
function firstNameInTar(beginning: string): string {
  let at = 0;
  while (beginning.startsWith("ustar", at + 257)) {
    const [name = ""] = beginning.slice(at, at + 100).split("\0", 1);
    if (!name.endsWith("/")) return name;
    at += 512;
  }
  return "";
}
