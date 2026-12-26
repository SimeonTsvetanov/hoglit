// The secret of one sign-in, and its scrambled form, which Google writes into the proof. The server compares the two
// (edge/src/signing-in/google-proof.ts), so both have to be written in the same way there and here.

const SECRET_BYTES = 32;

/** A secret and what Google is told of it. */
export interface SignInSecret {
  readonly secret: string;
  readonly nonce: string;
}

/** Writes bytes with the letters of base64url, without the `=` at the end. */
function writeOut(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

/** Makes a text that nobody can guess: 43 letters. */
export const makeUnguessable = (): string =>
  writeOut(crypto.getRandomValues(new Uint8Array(SECRET_BYTES)));

/** Makes the secret of one sign-in. */
export async function makeSecret(): Promise<SignInSecret> {
  const secret = makeUnguessable();
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return { secret, nonce: writeOut(new Uint8Array(digest)) };
}
