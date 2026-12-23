// Who is asking. The one question on which it depends whose records a request may see, so it has one small answer.

/** A signed-in reader, as far as the server knows one. */
export interface Reader {
  /** The scrambled account number: neither the one Google or Apple gives, nor a name or an email. */
  readonly account: string;
}

/**
 * Finds out which reader sent a request.
 *
 * @remarks
 * The answer comes from a checked proof in the `Authorization` header, never from an address or a body: those are only
 * what the app claims. The server hands the reader to the route. A route must not build a `Reader` itself; the compiler
 * does not stop it, the route kit does.
 */
export interface SignInCheck {
  /** Returns the reader, or `undefined` when the proof is missing or not valid. */
  readonly readerOf: (request: Request) => Promise<Reader | undefined>;
}

/** Recognises nobody. The server runs with it until sign-in is built, and refuses every request for a record. */
export const NOBODY_SIGNED_IN: SignInCheck = {
  readerOf: () => Promise.resolve(undefined),
};
