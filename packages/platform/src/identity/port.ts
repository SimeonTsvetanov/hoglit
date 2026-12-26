// Who the reader is: a proof of it from somebody whom both the reader and our server trust.
import { definePort, type Port, type Result } from "@app/core/contracts";

/** What our server takes for a sign-in. */
export interface IdentityProof {
  /** Who has made it. */
  readonly with: "google";
  /** Signed by Google: an "ID token". It holds the number of the account, and neither a name nor an address. */
  readonly proof: string;
  /** Only the app that has asked for the proof knows it. Without it the proof is worth nothing to anybody. */
  readonly secret: string;
}

/**
 * Asks the reader to sign in with an account they already have. Every body keeps the promises of the kit, `test/kit.ts`.
 *
 * @remarks
 * Nothing is asked and nobody is told anything before `ask`.
 *
 * On the web the page goes to Google and comes back anew. So `ask` ends there without an answer, and the page that comes back finds
 * it with `takeAnswer`.
 *
 * @example
 * const answer = (await port.takeAnswer()) ?? (hasTapped ? await port.ask() : undefined);
 */
export interface IdentityPort {
  /** Lets the reader choose an account. `undefined`: they have thought better of it, or the page is on its way out. Never rejects. */
  readonly ask: () => Promise<Result<IdentityProof | undefined>>;
  /** Returns the answer that this page came back with, once. `undefined` when there is none, or a no. Never rejects. */
  readonly takeAnswer: () => Promise<Result<IdentityProof> | undefined>;
}

/** Stands for the sign-in of the device: a composition root binds a body to it. */
export const identityPort: Port<IdentityPort> = definePort("platform.identity");
