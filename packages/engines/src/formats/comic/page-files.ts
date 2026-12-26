// What the opener asks of an archive, so that it does not have to know which kind it is.
import type { Bytes, Result } from "@app/core/contracts";

/** The files that hold the pages, whatever archive they lie in. */
export interface PageFiles {
  /** The paths of all files, in the order of the archive. */
  readonly paths: readonly string[];
  /** Reads one of them anew each time. */
  readonly read: (path: string) => Promise<Result<Bytes>>;
  /** Lets go of what the archive holds in the memory. One that is read from the file has nothing. */
  readonly close?: () => void;
}
