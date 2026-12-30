// Questions to a server, and its answers.
import { definePort, type Port, type Result } from "@app/core/contracts";

/** What a server is asked. */
export interface NetQuestion {
  /** The whole address, with `https://`. The security policy of the app has to name its server (`app/build/security-policy.ts`). */
  readonly address: string;
  /** Goes there as JSON. */
  readonly body: object;
  /** Says who asks: the text that the server gave when the reader signed in. */
  readonly session?: string | undefined;
}

/** What a server answers. */
export interface NetAnswer {
  /** The number of HTTP, from 200 to 499: 200 is a yes. What else there is, the server of the question knows. */
  readonly status: number;
  /** The JSON of the answer, which nobody has checked yet. `undefined` when it was none. */
  readonly body: unknown;
}

/** A file that is wanted from a server. */
export interface FileQuestion {
  /** As in a `NetQuestion`. */
  readonly address: string;
  /** The most bytes that are taken. A longer file is refused as soon as that is seen. */
  readonly maxSize: number;
  /** Hears how many bytes are here, and how many there will be when the server says so. */
  readonly onProgress?: ((loaded: number, whole: number | undefined) => void) | undefined;
  /** Ends it. */
  readonly signal?: AbortSignal | undefined;
}

/**
 * Asks servers. Every body keeps the promises of the kit, `test/kit.ts`.
 *
 * @remarks
 * A question without an answer is asked again, up to three times in all. So the same question can reach the server twice: ask only
 * what may be asked twice.
 *
 * No cookie goes along, and no address of the page that asks.
 *
 * @example
 * const answered = await port.ask({ address: "https://api.example.com/v1/sign-out", body: { session } });
 * if (!answered.ok) return answered; // SERVER_NOT_REACHED or SERVER_BUSY, which have words for the reader
 */
export interface NetPort {
  /** Returns the answer. Fails when none came, and when the server says that it cannot answer now. Never rejects. */
  readonly ask: (question: NetQuestion) => Promise<Result<NetAnswer>>;
  /** As `ask`, for what anybody may read: nothing goes along but the address. */
  readonly look: (address: string) => Promise<Result<NetAnswer>>;
  /**
   * Brings a file. Nothing goes along but the address, and it is asked for once: the reader sees that it failed, and decides.
   * Fails with `READER_FILE_TOO_LARGE`, or as `ask`. Never rejects.
   *
   * @returns The file, or `undefined` when `signal` ended it: that is an answer and no failure.
   */
  readonly bring: (question: FileQuestion) => Promise<Result<Blob | undefined>>;
  /**
   * Whether `bring` reaches a server that names no page which may read its files. A browser refuses that to every page, and there the
   * reader has to go to the server.
   */
  readonly bringsFromAnywhere: boolean;
}

/** Stands for the way to a server: a composition root binds a body to it. */
export const netPort: Port<NetPort> = definePort("platform.net");
