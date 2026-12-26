// POST /v1/sign-in — takes Google's proof of who somebody is and gives a session for this phone.
import * as z from "zod/mini";
import { defineOpenAction, type ServerAction } from "../action.ts";
import { signInSettings } from "../environment.ts";
import { scrambledWith } from "../signing-in/bytes.ts";
import type { KeySource } from "../signing-in/google-keys.ts";
import { googleAccountOf } from "../signing-in/google-proof.ts";
import { admitReader } from "../signing-in/readers.ts";
import { beginSession } from "../signing-in/sessions.ts";

const body = z.object({
  with: z.literal("google", "with is google"),
  proof: z
    .string("proof is the ID token")
    .check(z.maxLength(4096, "proof has at most 4096 letters")),
  secret: z.string().check(z.regex(/^[\w-]{43}$/, "secret is 32 random bytes in base64url")),
});

/** What signing in works with. A test gives its own keys and its own time. */
interface SignInTools {
  readonly keysOfGoogle: KeySource;
  /** The time in milliseconds. */
  readonly now: () => number;
}

/**
 * Makes the action.
 *
 * @remarks
 * The number of the Google account is scrambled in the same step and forgotten: it is neither stored nor logged, nor
 * given back to the app. "google:" stands before it, so that an account at Apple with the same number is another reader.
 */
export function createSignInAction({ keysOfGoogle, now }: SignInTools): ServerAction {
  return defineOpenAction({
    path: "/v1/sign-in",
    body,
    answer: async ({ body: { proof, secret }, environment }) => {
      const { clientId, accountKey, mostReaders } = signInSettings(environment);
      const number = await googleAccountOf({ proof, secret }, { clientId, keysOfGoogle });
      if (number === undefined) return { ok: false, code: "PROOF_REFUSED" };
      const reader = { account: await scrambledWith(accountKey, `google:${number}`) };
      const tools = { database: environment.DATABASE, now: now() };
      if (!(await admitReader(reader, { ...tools, mostReaders }))) {
        return { ok: false, code: "NOT_OPEN_YET" };
      }
      const session = await beginSession(reader, tools);
      return { ok: true, json: JSON.stringify({ session }) };
    },
  });
}
