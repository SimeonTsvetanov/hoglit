// Which kinds of books have pages of their own, each a picture. It can be known before a book is open, for the lists and the choices.

/** The kinds, as `Edition.format` names them. An engine whose publications have `fixedPages` gets its kind here. */
const FIXED_FORMATS: ReadonlySet<string> = new Set(["comic", "djvu", "pdf"]);

/** Says whether each chapter of an edition is one page, so that "page 12" is the same on every screen. */
export function hasFixedPages({ format }: { readonly format: string }): boolean {
  return FIXED_FORMATS.has(format);
}
