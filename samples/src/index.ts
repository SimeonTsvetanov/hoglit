// The door of the sample shelf: books and texts for the tests of every layer, by name. Nothing that ships may enter here;
// the structure check refuses it (rule "test code"). What lies on the shelf, and how to add to it: samples/README.md.
export type { Files } from "./files.ts";
export { HOSTILE_HOST, HOSTILE_MESSAGE } from "./hostile.ts";
export { type DictionaryForm, type DictionaryWord, makeStarDict } from "./make-dictionary.ts";
export { type DocxParts, makeDocx, makeOdt, type OdtParts } from "./make-office.ts";
export { type ChmParts, makeChm } from "./chm/make-chm.ts";
export { packLzx } from "./chm/pack-lzx.ts";
export type { DocSetting } from "./doc/doc-tables.ts";
export { type DocLine, type DocParts, type DocPiece, makeDoc } from "./doc/make-doc.ts";
export { packCompound } from "./doc/pack-compound.ts";
export { packOldRar, readPackedComic } from "./packed-comics.ts";
export { readDjvu } from "./stored-djvu.ts";
export { makePage, packTar, type PageLook, type Rgb } from "./make-comic.ts";
export { type Fb2Parts, type Fb2Picture, makeFb2 } from "./make-fb2.ts";
export { type MadeSound, makeMp3, makeWav } from "./made-sounds.ts";
export { makeMhtml, type SavedPageParts } from "./make-mhtml.ts";
export { makeMobi, type MobiFile, type MobiLine, type MobiParts } from "./mobi/make-mobi.ts";
export type { MarkedText } from "./marked-text.ts";
export {
  ALL_BOOKS,
  DAMAGED_BOOKS,
  MARKED_TEXTS,
  PLAIN_TEXTS,
  SOUND_BOOKS,
  type BookName,
  type MarkedTextName,
  type PlainTextName,
  type SoundBookName,
} from "./names.ts";
export { makePdf, type PdfParts } from "./make-pdf.ts";
export type { Oversize } from "./oversized.ts";
export { packBook, packZip } from "./pack-book.ts";
export type { SampleRecord } from "./record.ts";
export {
  makeCrowdedBook,
  makeOversizedBook,
  readBook,
  readMarkedText,
  readRecord,
  readText,
} from "./shelf.ts";
