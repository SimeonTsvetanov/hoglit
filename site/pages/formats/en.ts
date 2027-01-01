// The page about the kinds of files, in English.
import type { FormatsTexts } from "./texts.ts";

/** The texts of the page in English. */
export const FORMATS_EN: FormatsTexts = {
  title: "EPUB, MOBI, FB2, M4B: what {name} opens",
  description:
    "{name} opens {formatCount} kinds of DRM-free files: EPUB, KEPUB, MOBI, AZW3, FB2, PDF, Word, CBZ and CBR comics, MP3 and M4B audiobooks. Free, in your browser.",
  heading: "What {name} opens",
  lead: "{name} opens {formatCount} kinds of files: {bookFormats} for books and documents, {comicFormats} for comics and {audioFormats} for audiobooks. All of them stand on one shelf, and the hedgehog grows from all of them.",
  each: {
    EPUB: "The most common format for ebooks, versions 2 and 3.",
    KEPUB: "The books of Kobo e-readers.",
    MOBI: "Older Kindle books, without protection.",
    PRC: "The same books under the ending of Mobipocket, without protection.",
    AZW3: "Newer Kindle books, without protection.",
    FB2: "Known from Russian and Bulgarian libraries; opens from a ZIP too.",
    PDF: "Page by page, with search when there is text in it.",
    TXT: "Plain text. Chapters are found by their names.",
    HTML: "A saved web page.",
    MHTML: "A web page saved in one file, with its pictures.",
    Markdown: "Notes and texts with simple signs for headings.",
    SFB: "The format of the Bulgarian library “Моята библиотека”.",
    DOCX: "A Word document, with its notes and tables.",
    DOC: "The older documents of Word, from 1997 to 2007.",
    ODT: "A LibreOffice document.",
    RTF: "A document from almost any writing program.",
    CHM: "Help files of Windows, in which many books were given on.",
    DJVU: "Scanned books: each page as it was printed, with the text behind it.",
    CBZ: "A comic as a ZIP of pictures.",
    CBR: "A comic as a RAR of pictures.",
    CB7: "A comic as a 7-Zip of pictures.",
    CBT: "A comic as a TAR of pictures.",
    MP3: "One file, or many together as one audiobook.",
    M4B: "An audiobook in one file with chapters.",
    M4A: "The sound of phones and iTunes.",
    Opus: "A small file with good sound.",
    Vorbis: "OGG files.",
    FLAC: "Sound without loss.",
    WAV: "Sound without compression.",
  },
  convertHeading: "You can change the format too",
  convert: [
    "The converter of {name} turns a book into EPUB, KEPUB, FB2, Word, a web page or plain text, and fits the pictures to the screen of your e-reader.",
    "Many MP3 files become one audiobook with chapters, and the sound stays the same. All of it happens on your own device.",
  ],
  lockedHeading: "And books with protection?",
  locked: [
    "{name} opens only files without copy protection (DRM). When you add a locked file, the app tells you that it is locked.",
    "{name} does not remove the protection of a file.",
  ],
};
