// The socket for a form in which dictionaries are written.
import type { Entry } from "./index-file.ts";
import type { NamedFile } from "./named-files.ts";

/** A dictionary, read out of the files of its form. */
export interface ReadDictionary {
  /** What it calls itself, or the name of its file. */
  readonly name: string;
  readonly entries: readonly Entry[];
  /** The file with the texts, packed or not. */
  readonly texts: NamedFile;
  /** How a text is written: the letters that StarDict has for it, one for each piece. Empty when each piece names its own. */
  readonly types: string;
}

/** One form in which dictionaries are written. Every one passes the kit in `test/kit.ts`. */
export interface DictionaryFormat {
  /**
   * Reads every dictionary of this form among the files, and leaves out those of another one. Throws when one is broken.
   */
  readonly read: (files: readonly NamedFile[]) => Promise<readonly ReadDictionary[]>;
}

/** Finds a file that lies beside another one and has the same name with another ending. */
export function findBeside(
  files: readonly NamedFile[],
  { name }: NamedFile,
  endings: readonly string[],
): NamedFile | undefined {
  const stem = name.replace(/\.[^./]+$/, "").toLowerCase();
  const wanted = endings.map((ending) => stem + ending);
  return files.find((file) => wanted.includes(file.name.toLowerCase()));
}

/** Returns the name of a file without its folder and its ending. */
export function stemOf(name: string): string {
  return name.replace(/^.*\//, "").replace(/\.[^.]+$/, "");
}
