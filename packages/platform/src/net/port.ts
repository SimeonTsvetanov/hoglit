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
}

/** Stands for the way to a server: a composition root binds a body to it. */
export const netPort: Port<NetPort> = definePort("platform.net");
