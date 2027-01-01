// Tells DOCX, ODT, RTF and DOC by their first bytes. It stands in the manifest, so every reader loads it with the first screen.
import { type Bytes, charactersOf, firstNameInZip } from "@app/core/contracts";
import { COMPOUND_MARK } from "./doc/compound-mark.ts";

/** Stands before every file in a ZIP, and so many bytes before its name. */
const [FILE_SIGN, HEADER] = ["PK\x03\x04", 30];
const ODT = "mimetypeapplication/vnd.oasis.opendocument.text";
/** With one of these a ZIP begins that Word, Excel or PowerPoint has written. */
const FIRST_NAMES = /^(?:\[Content_Types\]\.xml$|_rels\/|docProps\/|word\/|customXml\/)/;
/** Where the text of the others lies: a table, slides, a drawing, a page for a printer, a program, a thing to be printed. */
const OF_OTHERS =
  /^(?:xl|ppt|visio|Documents|FixedDocSeq|3D|Metadata|package|tools|lib|extension)[./]/;

/**
 * Says whether a file is one of the four, whatever its name. Excel and PowerPoint kept their files in the same box as Word, and its first
 * bytes do not say what is in it: the opener does.
 */
export function knowsOffice(firstBytes: Bytes): boolean {
  const beginning = charactersOf(firstBytes);
  if (beginning.startsWith(COMPOUND_MARK)) return true;
  if (/^(?:\xef\xbb\xbf)?\s*\{\\rtf/.test(beginning)) return true;
  if (beginning.startsWith(FILE_SIGN) && beginning.startsWith(ODT, HEADER)) {
    return isText(beginning);
  }
  const names = beginning
    .split(FILE_SIGN)
    .slice(1)
    .map((file) => file.slice(HEADER - FILE_SIGN.length));
  return FIRST_NAMES.test(firstNameInZip(beginning)) && !names.some((name) => OF_OTHERS.test(name));
}

/** The media type of a document for texts goes on in those of its templates and of its pages for the web, and they hold a text too. */
const isText = (beginning: string): boolean =>
  !beginning.startsWith("-master", HEADER + ODT.length);
