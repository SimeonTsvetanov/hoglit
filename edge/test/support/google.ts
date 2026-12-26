// Plays Google for the tests: makes keys, signs proofs with them and gives the keys out as Google does.
import { sign } from "hono/jwt";
import type { HonoJsonWebKey } from "hono/utils/jwt/jws";
import { scrambled } from "../../src/signing-in/bytes.ts";

/** The number of our app at the Google of the tests. */
export const CLIENT_ID = "1-app.apps.googleusercontent.com";
/** What only the app that asks for a proof knows. */
export const SECRET = "s".repeat(43);

/** What may be different about a proof. A claim that is `undefined` is left out. */
export type Claims = Readonly<Record<string, unknown>>;

/** The Google of the tests. */
export interface TestGoogle {
  /** The keys it gives to everybody. */
  readonly keys: readonly HonoJsonWebKey[];
  /** Makes a proof that is good for the reader 42, for our app and for `SECRET`, except for what is changed. */
  readonly prove: (changes?: Claims) => Promise<string>;
}

const ALGORITHM = {
  name: "RSASSA-PKCS1-v1_5",
  hash: "SHA-256",
  modulusLength: 2048,
  publicExponent: new Uint8Array([1, 0, 1]),
};

/** Opens a Google with a key of its own, so that two of them do not believe each other's proofs. */
export async function openTestGoogle(kid = "key-1"): Promise<TestGoogle> {
  const pair = await crypto.subtle.generateKey(ALGORITHM, true, ["sign", "verify"]);
  const [open, own] = await Promise.all([
    crypto.subtle.exportKey("jwk", pair.publicKey),
    crypto.subtle.exportKey("jwk", pair.privateKey),
  ]);
  const nonce = await scrambled(SECRET);
  return {
    keys: [{ ...open, kid, alg: "RS256" }],
    prove: (changes = {}) => {
      const now = Math.floor(Date.now() / 1000);
      const usual = { iss: "https://accounts.google.com", aud: CLIENT_ID, sub: "42", nonce };
      const all = { ...usual, iat: now, exp: now + 3600, ...changes };
      return sign(all, { ...own, kid, alg: "RS256" }, "RS256");
    },
  };
}
