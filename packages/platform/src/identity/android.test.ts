// The body for the Android app keeps the promises of the kit, over a bridge that is made up.
import { describe, expect, it } from "vitest";
import { createAndroidIdentity, type SignInAnswer } from "./android.ts";
import { IDENTITY_KIT, type IdentityBench, MADE_UP_PROOF, type MadeUpReader } from "./test/kit.ts";

const ANSWERS: Readonly<Record<MadeUpReader, SignInAnswer>> = {
  chooses: { proof: MADE_UP_PROOF },
  "thinks better of it": {},
  cannot: { isImpossible: true },
};

function createBench() {
  const calls: unknown[][] = [];
  const nonces: string[] = [];
  let answer = (): Promise<SignInAnswer> => Promise.resolve({});
  const body = createAndroidIdentity(
    {
      nativePromise: (plugin, method, options) => {
        calls.push([plugin, method, options]);
        nonces.push((options as { readonly nonce: string }).nonce); // because the body sends it with every question
        return answer();
      },
    },
    { clientId: "123.apps.example.com" },
  );
  const bench: IdentityBench = {
    body,
    nonces: () => nonces,
    signIn: (reader) => {
      answer = () => Promise.resolve(ANSWERS[reader]);
      return body.ask();
    },
  };
  const breakBridge = (): void => {
    answer = () => Promise.reject(new Error("The plugin is not there."));
  };
  return { ...bench, calls, breakBridge };
}

describe("the body for the Android app", () => {
  it.each(IDENTITY_KIT)("$promise", ({ run }) => run(createBench()));

  it("ends without a word when the reader closes the window", async () => {
    const { signIn } = createBench();
    expect(await signIn("thinks better of it")).toEqual({ ok: true, value: undefined });
  });

  it("tells a phone without an account from a sign-in that failed", async () => {
    const { signIn, body, breakBridge } = createBench();
    expect(await signIn("cannot")).toMatchObject({ error: { code: "SIGN_IN_IMPOSSIBLE" } });
    breakBridge();
    expect(await body.ask()).toMatchObject({ error: { code: "SIGN_IN_FAILED" } });
  });
});
