// What a socket is to `pnpm new:piece`. A new socket is one file in sockets/, its templates in scripts/templates/ and one
// line in sockets.ts.
import type { Draft, RepositoryFiles } from "./draft.ts";

/** One kind of piece that the command can draft. */
export interface Socket {
  /** The word on the command line, such as `storage-step`. */
  readonly name: string;
  /** What a piece of it is, in a few words, for whoever looks for the right socket. */
  readonly what: string;
  /** The name of a piece, to show how one is called. */
  readonly example: string;
  /**
   * Makes the draft of a piece that passes the kit of the socket and is marked wherever the author has to think.
   *
   * @throws `ExpectedFailure` when the name is taken in a way that the check for existing files does not see.
   */
  readonly draft: (name: string, files: RepositoryFiles) => Draft;
}
