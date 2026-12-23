// The types of epub.js, written by us: the copied library has none. Only what our code calls. When it calls more,
// read the call in epub.js and add a line here and in declared-names.test.ts, which looks for the name there. Whether its type
// is right, only reading tells.

/** Reads the files of an opened archive. A path is as it stands in the archive: `OEBPS/chapter-1.xhtml`. */
export interface EpubArchive {
  /** Returns `null` when there is no such file; for a chapter, the parser then gets the text "null". */
  readonly loadText: (path: string) => Promise<string | null>;
  /**
   * The media type is the caller's: the engine gives none. Returns `null` when there is no such file; what the engine makes
   * of that stands at {@link EPUB.getCover}.
   */
  readonly loadBlob: (path: string) => Promise<Blob | null>;
  /** The unpacked size in bytes, 0 for a file that is not there. */
  readonly getSize: (path: string) => number;
}

/** One chapter: a part of the file in its reading order. */
export interface EpubSection {
  /** Its path in the archive. */
  readonly id: string;
  /** What `getSize` said. */
  readonly size: number;
  /** "no" for a part beside the reading order, such as a page of notes. */
  readonly linear: string | null;
  /** Parses the chapter anew. Nothing in it is cleaned. An XML mistake gives a document that holds a `parsererror`. */
  readonly createDocument: () => Promise<Document>;
  /** Turns an address written in this chapter into a path in the archive. */
  readonly resolveHref: (href: string) => string;
}

/** One line of the contents, with those below it. */
export interface EpubContentsEntry {
  /** Empty or missing when the file gives it no text. */
  readonly label?: string | null | undefined;
  /** For {@link EPUB.resolveHref}. `null` when it leads nowhere. */
  readonly href: string | null;
  /** Missing in a list of printed pages of EPUB 2. */
  readonly subitems?: readonly EpubContentsEntry[] | null;
}

/** An EPUB. Everything but the two loaders is there only after {@link EPUB.init}. */
export class EPUB {
  constructor(archive: EpubArchive);
  /**
   * What the file says about itself, by names such as "title", "author", "language" and "belongsTo". Each value may be a
   * text, an object by language, a list or missing, as the file has it: check it before use.
   */
  readonly metadata: Readonly<Record<string, unknown>>;
  /** The direction of the pages, "ltr", "rtl" or whatever else the file says. */
  readonly dir: string | null;
  readonly sections: readonly EpubSection[];
  readonly toc?: readonly EpubContentsEntry[] | null;
  /** Where the pages of the printed book begin. */
  readonly pageList?: readonly EpubContentsEntry[] | null;
  /** Reads what describes the book, no chapter. Rejects with an `Error` when that is missing or no XML. */
  init(): Promise<this>;
  /**
   * Finds the chapter behind an address of the contents, or behind what a section resolved.
   *
   * @returns The place of the chapter in the reading order that the file writes down, -1 for a file outside it, and how to
   * find the element in it. `null` when the book has no such file.
   * @throws `URIError` when the address is badly written.
   * @remarks
   * Do not use `index` as a place in {@link EPUB.sections}: that list leaves out the entries whose file the book does not
   * name, and `index` counts them too, so after such an entry it leads to a wrong chapter. Find the section by its `id`,
   * which is the address up to the "#".
   */
  resolveHref(
    href: string,
  ): { readonly index: number; readonly anchor: (chapter: Document) => Element | 0 | null } | null;
  /** Says whether an address leads out of the book. */
  isExternal(href: string): boolean;
  /**
   * Returns the picture on the cover, or `null` when the file names none. When it names one that the archive does not have,
   * and `loadBlob` returns `null` for it, this is a `Blob` with the text "null": let `loadBlob` reject, or ask `getSize`
   * first.
   */
  getCover(): Promise<Blob | null>;
  /** Lets go of the addresses that the engine made for parts of the book. */
  destroy(): void;
}
