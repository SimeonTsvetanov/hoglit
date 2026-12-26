// Signs in with Google on the web: the page goes to Google and comes back with the proof in its address.
//
// No script of Google runs in the app, so Google learns of nobody who does not tap the button. The form of the address:
// https://developers.google.com/identity/openid-connect/reference.
import type { Failure, Result } from "@app/core/contracts";
import { ANSWER_KEY } from "./answer-key.ts";
import type { IdentityPort, IdentityProof } from "./port.ts";
import { makeSecret, makeUnguessable } from "./secret.ts";

/** What this body needs of a browser. A test gives its own. */
export interface SignInWindow {
  /** What stays while the page is away, and only in this window: `sessionStorage`. */
  readonly kept: Pick<Storage, "getItem" | "setItem" | "removeItem">;
  /** Takes the page to another address. */
  readonly goTo: (address: string) => void;
  /** Calls when the page is shown again although it was left, as with Back. */
  readonly onceShownAgain: (call: () => void) => void;
}

/** The app as Google knows it. */
export interface GoogleApp {
  readonly clientId: string;
  /** Where Google sends the page back to. Google takes only an address that the owner has named there. */
  readonly returnAddress: string;
}

const GOOGLE = "https://accounts.google.com/o/oauth2/v2/auth";
/** What was asked, kept until the answer is there. */
const QUESTION_KEY = "sign-in-question";

const failWith = (cause: string): { readonly ok: false; readonly error: Failure } => ({
  ok: false,
  error: { code: "SIGN_IN_FAILED", cause },
});

const browser: SignInWindow = {
  get kept() {
    return sessionStorage;
  },
  goTo: (address) => {
    location.assign(address);
  },
  onceShownAgain: (call) => {
    addEventListener("pageshow", call, { once: true });
  },
};

/** Creates the body for a browser. */
export function createWebIdentity(app: GoogleApp, page: SignInWindow = browser): IdentityPort {
  return {
    ask: async () => {
      const { secret, nonce } = await makeSecret();
      const state = makeUnguessable();
      try {
        page.kept.setItem(QUESTION_KEY, `${state} ${secret}`);
      } catch {
        return failWith("The browser keeps nothing for this window.");
      }
      page.goTo(addressOf(app, { state, nonce }));
      return new Promise((resolve) => {
        page.onceShownAgain(() => {
          resolve({ ok: true, value: undefined });
        });
      });
    },
    takeAnswer: () => Promise.resolve(takeAnswer(page.kept)),
  };
}

function addressOf(
  { clientId, returnAddress }: GoogleApp,
  { state, nonce }: { readonly state: string; readonly nonce: string },
): string {
  const question = new URLSearchParams({
    client_id: clientId,
    redirect_uri: returnAddress,
    response_type: "id_token",
    scope: "openid", // the number of the account, and neither a name nor an address
    prompt: "select_account",
    state,
    nonce,
  });
  return `${GOOGLE}?${question.toString()}`;
}

function takeAnswer(kept: SignInWindow["kept"]): Result<IdentityProof> | undefined {
  const [answer, question] = [ANSWER_KEY, QUESTION_KEY].map((key) => {
    const text = kept.getItem(key);
    if (text !== null) kept.removeItem(key);
    return text;
  });
  if (answer === null || answer === undefined) return undefined;
  const given = new URLSearchParams(answer);
  const [state, secret] = question?.split(" ") ?? [];
  // Somebody else could lead a reader here with an answer of their own, to have the reading of the reader in their profile.
  if (secret === undefined || given.get("state") !== state) {
    return failWith("The answer is not to a question of this window.");
  }
  const proof = given.get("id_token");
  const error = given.get("error");
  if (error === "access_denied") return undefined; // the reader has thought better of it
  if (proof === null) return failWith(`Google says: ${error ?? "nothing"}.`);
  return { ok: true, value: { with: "google", proof, secret } };
}
