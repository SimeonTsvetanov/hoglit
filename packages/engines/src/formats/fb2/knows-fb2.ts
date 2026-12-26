// Tells an FB2 by its first bytes. It stands in the manifest, so every reader loads it with the first screen.
import { type Bytes, charactersOf, firstNameInZip } from "@app/core/contracts";

/** The element that an FB2 is, also with a prefix. A page of HTML that only speaks of it writes "&lt;". */
const ROOT = /<(?:[\w-]+:)?FictionBook[\s>]/;

/** Says whether a file is an FB2, or a ZIP whose first file is one. */
export function knowsFb2(firstBytes: Bytes): boolean {
  const beginning = charactersOf(firstBytes);
  // In UTF-16 every other byte of such letters is 0.
  return ROOT.test(beginning.replaceAll("\0", "")) || /\.fb2$/i.test(firstNameInZip(beginning));
}
