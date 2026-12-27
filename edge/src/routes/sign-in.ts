// POST /v1/sign-in — takes Google's proof of who somebody is and gives a session for this phone.
import * as z from "zod/mini";
import { defineOpenAction, type ServerAction } from "../action.ts";
import { signInSettings } from "../environment.ts";
import { scrambledWith } from "../signing-in/bytes.ts";
import type { KeySource } from "../signing-in/google-keys.ts";
import { googleAccountOf } from "../signing-in/google-proof.ts";
import { isInvitation } from "../signing-in/invitation.ts";
import { beginSession } from "../signing-in/sessions.ts";

const body = z.object({
  with: z.literal("google", "with is google"),
  proof: z
    .string("proof is the ID token")
    .check(z.maxLength(4096, "proof has at most 4096 letters")),
  secret: z.string().check(z.regex(/^[\w-]{43}$/, "secret is 32 random bytes in base64url")),
  // Asked for only when INVITE_NEEDED was the answer: whoever has a profile never sees the question.
  invite: z.optional(
    z.string("invite is a text").check(z.maxLength(100, "invite has at most 100 letters")),
  ),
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
    answer: async ({ body: { proof, secret, invite = "" }, environment }) => {
      const { clientId, accountKey, mostReaders, invitation } = signInSettings(environment);
      const number = await googleAccountOf({ proof, secret }, { clientId, keysOfGoogle });
      if (number === undefined) return { ok: false, code: "PROOF_REFUSED" };
      const reader = { account: await scrambledWith(accountKey, `google:${number}`) };
      const isInvited =
        invitation === "nobody needs one" || (await isInvitation(invitation, invite));
      const tools = { database: environment.DATABASE, now: now(), mostReaders, isInvited };
      const session = await beginSession(reader, tools);
      if (session === undefined) {
        return { ok: false, code: isInvited ? "NOT_OPEN_YET" : "INVITE_NEEDED" };
      }
      return { ok: true, json: JSON.stringify({ session }) };
    },
  });
}
