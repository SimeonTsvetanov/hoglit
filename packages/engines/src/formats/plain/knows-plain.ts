// Tells a text without any format of its own, and one whose marks are written by hand. It stands in the manifest, so every reader loads it
// with the first screen.
import { type Bytes, charactersOf, FIRST_BYTES, firstNameInZip } from "@app/core/contracts";

/** What another format begins with that is written in letters too: PDF, RTF, and XML that is no page. */
const OTHER_FORMAT =
  /^(?:\xef\xbb\xbf)?\s*(?:%PDF-|\{\\rtf|<\?xml(?![^]*<html\b)|<(?:svg|FictionBook|opml|rss|feed)\b)/i;
/** What no text has. The end of a page (12) is written in some old ones. */
// eslint-disable-next-line no-control-regex -- because it is about them
const NO_LETTER = /[\0-\x08\x0b\x0e-\x1f\x7f]/;
/** The marks at the beginning of UTF-16. */
const UTF_16 = /^(?:\xff\xfe|\xfe\xff)/;
const ZIPPED = /\.(?:txt|sfb|md|markdown)$/i;

/** Says whether a file is a text that can be read as it is, or a ZIP whose first file is named like one. */
export function knowsPlain(firstBytes: Bytes): boolean {
  const beginning = charactersOf(firstBytes);
  if (ZIPPED.test(firstNameInZip(beginning))) return true;
  if (UTF_16.test(beginning)) return beginning.length > 2 && /[^\0-\x20]/.test(beginning.slice(2));
  if (NO_LETTER.test(beginning) || OTHER_FORMAT.test(beginning) || beginning.trim() === "") {
    return false;
  }
  return isUtf8(firstBytes) || isMostlyLetters(beginning);
}

/** Says whether the bytes are UTF-8. Where only the beginning is there, the last letter may be cut. */
export function isUtf8(bytes: Bytes): boolean {
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes, {
      stream: bytes.length >= FIRST_BYTES,
    });
    return true;
  } catch {
    return false; // because it throws at the first byte that is none
  }
}

/** In the old encodings of one byte every file is a text, so it has to look like one. */
function isMostlyLetters(beginning: string): boolean {
  const letters = beginning.match(/[a-z\s\xc0-\xff]/gi)?.length ?? 0;
  return letters > beginning.length * 0.7;
}
