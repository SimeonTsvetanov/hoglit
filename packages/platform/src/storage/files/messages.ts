// What the page and the worker say to each other while one file is copied. Each file has a line of its own, so that several
// can be copied at once and no message needs a number: the worker asks for a piece, the page answers, and so on until the
// worker tells the outcome.
import type { Bytes, Result } from "@app/core/contracts";
import type { StoredFile } from "./port.ts";

/** Begins a copy: the size of the file, and the end of the line that the worker speaks on. */
export interface CopyOrder {
  readonly size: number;
  /** Whether to take its fingerprint only, and to write nothing. */
  readonly isOnlyMeasured: boolean;
  readonly line: MessagePort;
}

/** Asks for the bytes from `from` up to, but not including, `to`. The page answers with a {@link Piece}. */
export interface PieceOrder {
  readonly from: number;
  readonly to: number;
}

/** What the page read. */
export type Piece = Result<Bytes>;

/** Everything that the worker says: it needs a piece, or it is done. */
export type WorkerMessage = PieceOrder | { readonly outcome: Result<StoredFile> };

/** Makes a result fit into a message. Not every error can be copied into one; its words can. */
export function sendable<Value>(result: Result<Value>): Result<Value> {
  if (result.ok || result.error.cause === undefined) return result;
  return { ok: false, error: { ...result.error, cause: wordsOf(result.error.cause) } };
}

function wordsOf(cause: unknown): string {
  if (typeof cause === "string") return cause; // because it came in a message itself
  return cause instanceof Error ? String(cause) : "Something that is no error was thrown.";
}
