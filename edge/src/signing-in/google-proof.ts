// Google's proof of who somebody is (an "ID token"), checked as Google asks for it:
// https://developers.google.com/identity/openid-connect/openid-connect, "Validating an ID token".
import { verifyWithJwks } from "hono/jwt";
import * as z from "zod/mini";
import { scrambled } from "./bytes.ts";
import type { KeySource } from "./google-keys.ts";

/** Google writes its own name in both ways. */
const ISSUER = /^(?:https:\/\/)?accounts\.google\.com$/;

/**
 * What we read of a proof. Everything else in it, a name or an email that we never asked for, is dropped here.
 *
 * `exp` must be there: the check of the signature lets a proof without an end pass.
 */
const claims = z.object({
  sub: z.string().check(z.minLength(1), z.maxLength(255)),
  exp: z.number(),
  nonce: z.string(),
});

/** What an app sends to sign in. */
export interface GoogleProof {
  /** The proof itself, signed by Google. */
  readonly proof: string;
  /**
   * A text that only the app that asked for the proof knows.
   *
   * Google was told its scrambled form and wrote it into the proof. So a proof that somebody finds, in a history or in a
   * log, is worth nothing without this text.
   */
  readonly secret: string;
}

/**
 * Finds out for whom Google made a proof.
 *
 * @returns the number of the Google account, or `undefined` when the proof is not from Google, not for our app, too old
 * or not the one this app asked for. Which of these it was is told to nobody.
 *
 * @throws {@link Error} when Google's keys cannot be had: then the proof is neither good nor bad.
 */
export async function googleAccountOf(
  { proof, secret }: GoogleProof,
  { clientId, keysOfGoogle }: { readonly clientId: string; readonly keysOfGoogle: KeySource },
): Promise<string | undefined> {
  const keys = [...(await keysOfGoogle())];
  const payload = await checkedPayload(proof, clientId, keys);
  const read = z.safeParse(claims, payload);
  if (!read.success || read.data.nonce !== (await scrambled(secret))) return undefined;
  return read.data.sub;
}

/** Returns what stands in the proof, or `undefined` when anything about it is wrong. */
async function checkedPayload(
  proof: string,
  clientId: string,
  keys: Awaited<ReturnType<KeySource>>,
): Promise<unknown> {
  try {
    return await verifyWithJwks(proof, {
      keys: [...keys],
      allowedAlgorithms: ["RS256"],
      // Only what Google asks for. The time at which a proof was made may be a second ahead of our clock.
      verification: { iss: ISSUER, aud: clientId, iat: false, nbf: false },
    });
  } catch {
    // Not logged on purpose: the message of the error holds the whole proof.
    return undefined;
  }
}
