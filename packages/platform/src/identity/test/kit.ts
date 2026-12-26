// The kit of the identity port: what every body promises, whoever asks the reader. For tests only.
import type { KitCheck } from "@app/core/contracts";
import type { IdentityPort, IdentityProof } from "../port.ts";

/** What the reader does when Google asks them. */
export type MadeUpReader = "chooses" | "thinks better of it" | "cannot";

/** One device with a reader before it. */
export interface IdentityBench {
  /**
   * Signs in from the first tap to the last answer. On the web a second page finds that one, after the first has gone.
   *
   * @returns what came of it, as `ask` or `takeAnswer` says it.
   */
  readonly signIn: (reader: MadeUpReader) => ReturnType<IdentityPort["ask"]>;
  /** What Google was told in place of the secret, for each sign-in. */
  readonly nonces: () => readonly string[];
  /** The body as it stands before anybody taps anything. */
  readonly body: IdentityPort;
}

/** The proof that the made-up Google gives. */
export const MADE_UP_PROOF = "head.claims.signature";

function expectSame(what: string, found: unknown, wanted: unknown): void {
  if (JSON.stringify(found) !== JSON.stringify(wanted)) {
    throw new Error(`${what}: ${JSON.stringify(found)} and not ${JSON.stringify(wanted)}.`);
  }
}

async function chooseAccount({ signIn }: IdentityBench): Promise<IdentityProof> {
  const answer = await signIn("chooses");
  if (!answer.ok || answer.value === undefined) throw new Error("Nobody was signed in.");
  return answer.value;
}

/** Scrambles as the server does before it compares: SHA-256 in base64url. */
async function scramble(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  const base64 = btoa(String.fromCharCode(...new Uint8Array(digest)));
  return base64.replaceAll("+", "-").replaceAll("/", "_").replace("=", "");
}

/**
 * Everything an identity body promises.
 *
 * @example
 * it.each(IDENTITY_KIT)("$promise", ({ run }) => run(createBench()));
 */
export const IDENTITY_KIT: readonly KitCheck<IdentityBench>[] = [
  {
    promise: "brings the proof of the account that the reader has chosen",
    run: async (bench: IdentityBench): Promise<void> => {
      const { with: maker, proof } = await chooseAccount(bench);
      expectSame("It brought", [maker, proof], ["google", MADE_UP_PROOF]);
    },
  },
  {
    promise: "tells Google the scrambled secret, and gives the secret itself to the app alone",
    run: async (bench: IdentityBench): Promise<void> => {
      const { secret } = await chooseAccount(bench);
      if (!/^[\w-]{43}$/.test(secret)) throw new Error(`The server refuses "${secret}".`);
      expectSame("Google was told", bench.nonces(), [await scramble(secret)]);
    },
  },
  {
    promise: "has another secret for each sign-in",
    run: async (bench: IdentityBench): Promise<void> => {
      const [first, second] = [await chooseAccount(bench), await chooseAccount(bench)];
      if (first.secret === second.secret) throw new Error("Both have the same secret.");
    },
  },
  {
    promise: "says when it cannot be done",
    run: async ({ signIn }: IdentityBench): Promise<void> => {
      expectSame("It succeeded", (await signIn("cannot")).ok, false);
    },
  },
  {
    promise: "has no answer while nobody has asked",
    run: async ({ body, nonces }: IdentityBench): Promise<void> => {
      expectSame("It found", await body.takeAnswer(), undefined);
      expectSame("Google was told", nonces(), []);
    },
  },
];
