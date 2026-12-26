// Signs in with Google in the Android app, with the window of the phone that shows its accounts. The Kotlin half:
// the plugin "Identity" of the Android app, which comes with the opening of the sign-in.
import type { IdentityPort } from "./port.ts";
import { makeSecret } from "./secret.ts";

/** What the Kotlin half answers. */
export interface SignInAnswer {
  /** The proof. It is missing when the reader closed the window. */
  readonly proof?: string;
  /** The phone has no Google account, or no services of Google. */
  readonly isImpossible?: boolean;
}

/** The part of Capacitor's bridge that this body uses. */
export interface IdentityBridge {
  readonly nativePromise: (
    plugin: string,
    method: string,
    options?: object,
  ) => Promise<SignInAnswer>;
}

/** Creates the body over the bridge of the Android app. */
export function createAndroidIdentity(
  bridge: IdentityBridge,
  { clientId }: { readonly clientId: string },
): IdentityPort {
  return {
    ask: async () => {
      const { secret, nonce } = await makeSecret();
      try {
        const answer = await bridge.nativePromise("Identity", "ask", { clientId, nonce });
        if (answer.isImpossible === true) {
          return { ok: false, error: { code: "SIGN_IN_IMPOSSIBLE" } };
        }
        const { proof } = answer;
        return {
          ok: true,
          value: proof === undefined ? undefined : { with: "google", proof, secret },
        };
      } catch (cause) {
        return { ok: false, error: { code: "SIGN_IN_FAILED", cause } };
      }
    },
    // The page never leaves, so none comes back.
    takeAnswer: () => Promise.resolve(undefined),
  };
}
