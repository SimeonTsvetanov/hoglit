// The socket of the format engines: how an engine says which files are its own, and how it opens one.
import type { BookFile, Bytes } from "./book-file.ts";
import type { LoadPart } from "./manifest.ts";
import type { Publication } from "./publication.ts";
import type { Result } from "./result.ts";

/** Opens the files of one format, or of a few that are close to each other. The kit, `OPENER_KIT`, tries it. */
export interface BookOpener {
  /**
   * Opens a book. Files come from anywhere, so nothing in one may make this throw: a damaged, locked or too large file is a
   * failure with a code.
   *
   * @param file - Read part by part, now and for as long as the publication is open.
   * @returns The opened book, which the caller has to close. After a failure there is nothing to close.
   */
  readonly open: (file: BookFile) => Promise<Result<Publication>>;
}

/**
 * What the manifest of a format engine says: which files are its own, and where the part is that opens them.
 *
 * @example
 * opens: {
 *   knows: (firstBytes) => hasTextAt(firstBytes, 60, "BOOKMOBI"),
 *   opener: () => import("./opener.ts").then((file) => file.mobiOpener),
 * },
 */
export interface OpensBooks {
  /**
   * Tells whether a file is of this engine by its first {@link FIRST_BYTES}, or all of it when it is shorter. Nobody asks
   * for the name of the file: names are often wrong.
   *
   * @remarks
   * Say yes to a damaged file too, so that the reader hears "damaged" and not "unknown". Say no to what another engine may
   * know: two that know the same file are a mistake of ours, and the registry then throws. So a ZIP is known by what is
   * in it, and plain text by not beginning like any other format.
   *
   * It never throws, however few bytes there are, and says no when there is none. Every engine is asked about every file,
   * also when it is off, so a throw in one would stop the books of all formats.
   *
   * It stands in the manifest, so every reader loads it with the first screen, and it runs for every file. Keep it to a few
   * comparisons, without an import of the engine.
   */
  readonly knows: (firstBytes: Bytes) => boolean;
  /** Loads the opener when the first file of the engine is opened. */
  readonly opener: LoadPart<BookOpener>;
}
