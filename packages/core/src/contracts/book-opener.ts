// The socket of the format engines: how an engine says which files are its own, and how it opens one.
import type { BookFile, Bytes } from "./book-file.ts";
import type { Recording } from "./edition.ts";
import type { LoadPart } from "./manifest.ts";
import type { Picture, Publication } from "./publication.ts";
import type { Result } from "./result.ts";

/** Opens the texts of one format, or of a few that are close to each other. The kit, `OPENER_KIT`, tries it. */
export interface BookOpener {
  /** Left out: a text is what most engines open. A {@link SoundOpener} says `"audio"`. */
  readonly medium?: "text";
  /**
   * Opens a book. Files come from anywhere, so nothing in one may make this throw: a damaged, locked or too large file is a
   * failure with a code.
   *
   * @param file - Read part by part, now and for as long as the publication is open.
   * @returns The opened book, which the caller has to close. After a failure there is nothing to close.
   */
  readonly open: (file: BookFile) => Promise<Result<Publication>>;
}

/** What a file with a recording says about itself. Nothing has to be closed. */
export interface SoundBook extends Pick<Publication, "format" | "title" | "authors" | "language"> {
  /** Such as those of the {@link Publication}: empty when the file names none. */
  readonly recording: Recording;
  /** The picture in the file. Missing when it has none. */
  readonly cover: Picture | undefined;
}

/** Opens the files of recordings. */
export interface SoundOpener {
  readonly medium: "audio";
  /** Reads all that is stored about a recording. The promises are those of {@link BookOpener.open}. */
  readonly open: (file: BookFile) => Promise<Result<SoundBook>>;
  /**
   * Makes one file of each book, because a recording often comes as a file for each chapter: files that were chosen together, or lie in one folder,
   * and belong to one book, or an archive with them. Nothing is copied: the new file reads from the old ones when it is read.
   *
   * @param files - Files that this opener knows, in any order.
   * @returns A file for each book, with the places of its parts in `files`. A single recording is returned as it is, and so is
   * a file that cannot be read: `open` then says why.
   */
  readonly gather: (files: readonly NamedFile[]) => Promise<readonly GatheredFile[]>;
}

/** A file with the name that the reader knows. */
export interface NamedFile extends BookFile {
  readonly name: string;
  /** Names the folder in which it lies, for a file that came with others out of several. The words of it mean nothing. */
  readonly folder?: string | undefined;
}

/** The file of one book, and which of the given files it was made of. */
export interface GatheredFile {
  readonly file: NamedFile;
  readonly madeOf: readonly NamedFile[];
}

/** What opens a file: a text or a recording. */
export type FileOpener = BookOpener | SoundOpener;

/**
 * Tells whether a file is of an engine by its first {@link FIRST_BYTES}, or all of it when it is shorter. Nobody asks for the name
 * of the file: names are often wrong.
 *
 * @remarks
 * Say yes to a damaged file too, so that the reader hears "damaged" and not "unknown". Say no to what another engine may know: two
 * that know the same file are a mistake of ours, and the registry then throws. So a ZIP is known by what is in it, and plain text by
 * not beginning like any other format.
 *
 * It never throws, however few bytes there are, and says no when there is none. Every engine is asked about every file, also when it
 * is off, so a throw in one would stop the books of all formats.
 *
 * It is loaded together with those of all other engines and runs for every file. Keep it to a few comparisons in a file named
 * `knows-….ts`, without an import of the engine.
 */
export type KnowsFile = (firstBytes: Bytes) => boolean;

/**
 * What the manifest of a format engine says: which files are its own, and where the part is that opens them.
 *
 * @example
 * opens: {
 *   knows: () => import("./knows-mobi.ts").then((file) => file.knowsMobi),
 *   opener: () => import("./opener.ts").then((file) => file.mobiOpener),
 * },
 */
export interface OpensBooks<Opener extends FileOpener = FileOpener> {
  /** Loads what knows the files of this engine. All engines are asked together, when the first file is added. */
  readonly knows: LoadPart<KnowsFile>;
  /** Says that its files are recordings, so that nobody takes the engine for one that opens texts. */
  readonly medium?: "audio";
  /** Loads the opener when the first file of the engine is opened. */
  readonly opener: LoadPart<Opener>;
}
