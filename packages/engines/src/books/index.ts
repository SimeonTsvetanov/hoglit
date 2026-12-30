// The door of engine.books, imported as "@app/engines/books". What others may use is named here, one by one.
export { engineBooks } from "./module.ts";
export { checksumOf } from "./archive/checksum.ts";
export { joinBytes, layOutZip, type ZipEntry } from "./archive/lay-out-zip.ts";
export { ARCHIVE_LIMITS, type ArchiveLimits, MOST_TEXT_BYTES } from "./archive/limits.ts";
export { type Archive, openArchive } from "./archive/open-archive.ts";
export { type BookAddress, resolveAddress, resolvePath } from "./archive/paths.ts";
export { type LinkGoal, readLinkName } from "./chapter/link-names.ts";
export { freeOfAddresses } from "./chapter/style-addresses.ts";
export type { BookLists, ContentsLine } from "./contents/place-contents.ts";
export {
  failDamaged,
  failLocked,
  failNotUnpacked,
  failTooLarge,
  failWithPassword,
  isDamage,
} from "./failures.ts";
export { findPictureType } from "./picture-type.ts";
export { decodeText, findEncoding } from "./markup/decode-text.ts";
export {
  attributeOf,
  attributesOf,
  elementsIn,
  makeElement,
  type MarkupAttribute,
  type MarkupElement,
  textOf,
  walk,
} from "./markup/markup.ts";
export { readHtml, readMarkup } from "./markup/read-markup.ts";
export { dropListedTitles, guessHeading, guessTitles } from "./written/guess-titles.ts";
export { publishWritten, type WrittenPictures } from "./written/publish-written.ts";
export {
  type Content,
  joinLines,
  write,
  type WrittenNote,
  type WrittenText,
} from "./written/written-text.ts";
export { type BookParts, createPublication, makeChapter, type ReadChapter } from "./publication.ts";
